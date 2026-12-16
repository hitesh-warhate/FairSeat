import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env';
import { PrismaService } from '../../infra/prisma.service';
import { RedisService } from '../../infra/redis.service';
import { TmdbClient, type TmdbMovieDetails } from './tmdb.client';

const LANGUAGES: Record<string, string> = {
  hi: 'Hindi', en: 'English', ta: 'Tamil', te: 'Telugu', ml: 'Malayalam', kn: 'Kannada', mr: 'Marathi',
  bn: 'Bengali', pa: 'Punjabi', gu: 'Gujarati', ja: 'Japanese', ko: 'Korean', es: 'Spanish', fr: 'French', zh: 'Chinese',
};

/** Showtimes per screen per day, India time. */
const SLOTS = ['10:00', '13:15', '16:30', '19:45', '22:45'];
/** Regional films get extra screens in their home market, like real Indian cinema programming. */
const CITY_LANGUAGE: Record<string, string[]> = {
  Mumbai: ['Hindi', 'Marathi'], Pune: ['Marathi', 'Hindi'], 'Delhi NCR': ['Hindi', 'Punjabi'], Bengaluru: ['Kannada', 'Tamil', 'Telugu'],
  Hyderabad: ['Telugu'], Chennai: ['Tamil'], Kolkata: ['Bengali', 'Hindi'],
};
const DAYS_AHEAD = 4; // today + 3 more days, so fans always see 3 full days
const STATUS_KEY = 'catalog:sync:last';

export interface SyncStatus {
  configured: boolean;
  running: boolean;
  lastRun: null | {
    at: string;
    ok: boolean;
    imported: number;
    unlisted: number;
    showsCreated: number;
    error?: string;
    durationMs: number;
  };
}

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'movie';

/**
 * Live movie catalogue (TMDB).
 *  1. Fetch the movies "now playing" in India from TMDB, most popular first.
 *  2. Upsert each as a FairSeat MOVIE event with real poster, rating, genres, cast, certificate.
 *  3. Hide movies that have left cinemas (and the demo movies once real ones exist).
 *  4. Schedule showtimes for the next 3 days across every cinema screen, priced from the cinema's
 *     published rate card — so the all-in price and the 24-hour tier rule still hold.
 * Idempotent: running it again only adds what is missing.
 */
@Injectable()
export class CatalogSyncService {
  private readonly log = new Logger(CatalogSyncService.name);
  private readonly tmdb = new TmdbClient();
  private running = false;

  constructor(
    private readonly db: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async status(): Promise<SyncStatus> {
    return { configured: TmdbClient.configured(), running: this.running, lastRun: await this.redis.getJson(STATUS_KEY) };
  }

  async run(): Promise<SyncStatus> {
    if (!TmdbClient.configured()) return this.status();
    if (this.running) return this.status();
    this.running = true;
    const started = Date.now();
    try {
      const movies = await this.fetchNowPlaying();
      const organizer = await this.cinemaOrganizer();
      const eventIds: string[] = [];
      for (const m of movies) eventIds.push(await this.upsertMovie(m, organizer.id));

      let unlisted = 0;
      if (eventIds.length) {
        const r1 = await this.db.event.updateMany({ where: { source: 'TMDB', id: { notIn: eventIds }, listed: true }, data: { listed: false } });
        const r2 = await this.db.event.updateMany({ where: { source: 'SEED', category: 'MOVIE', listed: true }, data: { listed: false } });
        unlisted = r1.count + r2.count;
      }
      const showsCreated = await this.scheduleShows(eventIds, organizer.id);

      const lastRun = { at: new Date().toISOString(), ok: true, imported: eventIds.length, unlisted, showsCreated, durationMs: Date.now() - started };
      await this.redis.setJson(STATUS_KEY, lastRun, 30 * 24 * 3600);
      this.log.log(`TMDB sync: ${eventIds.length} movies, ${showsCreated} new shows, ${unlisted} unlisted`);
      return this.status();
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      this.log.error(`TMDB sync failed: ${error}`);
      await this.redis.setJson(STATUS_KEY, { at: new Date().toISOString(), ok: false, imported: 0, unlisted: 0, showsCreated: 0, error, durationMs: Date.now() - started }, 30 * 24 * 3600);
      return this.status();
    } finally {
      this.running = false;
    }
  }

  private async fetchNowPlaying(): Promise<TmdbMovieDetails[]> {
    const first = await this.tmdb.nowPlaying(1);
    const more = await Promise.all(
      Array.from({ length: Math.min(first.total_pages, 5) - 1 }, (_, i) => this.tmdb.nowPlaying(i + 2).catch(() => ({ results: [], total_pages: 0 }))),
    );
    const pages = [first, ...more];
    const seen = new Set<number>();
    const list = pages
      .flatMap((p) => p.results)
      .filter((m) => !seen.has(m.id) && seen.add(m.id))
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, env.tmdb.maxMovies);
    const details: TmdbMovieDetails[] = [];
    for (let i = 0; i < list.length; i += 3) {
      details.push(
        ...(await Promise.all(
          list.slice(i, i + 3).map((m) =>
            this.tmdb.details(m.id).catch((e: Error) => {
              this.log.warn(`TMDB details for "${m.title}" failed after retries: ${e.message}`);
              return { ...m, runtime: null, genres: [] } as TmdbMovieDetails;
            }),
          ),
        )),
      );
    }
    return details;
  }

  private async cinemaOrganizer() {
    const existing = await this.db.organizer.findFirst({ where: { name: env.tmdb.cinemaOrganizer } });
    return existing ?? this.db.organizer.create({ data: { name: env.tmdb.cinemaOrganizer } });
  }

  private certificate(m: TmdbMovieDetails) {
    const india = m.release_dates?.results.find((r) => r.iso_3166_1 === env.tmdb.region);
    return india?.release_dates.map((d) => d.certification).find((c) => c.trim()) ?? null;
  }

  private async upsertMovie(m: TmdbMovieDetails, organizerId: string): Promise<string> {
    const externalId = `tmdb:${m.id}`;
    const data = {
      title: m.title,
      description: m.overview?.trim() || 'Synopsis coming soon.',
      language: LANGUAGES[m.original_language] ?? m.original_language.toUpperCase(),
      durationMin: m.runtime || null,
      certificate: this.certificate(m),
      posterUrl: this.tmdb.image(m.poster_path, 'w500'),
      backdropUrl: this.tmdb.image(m.backdrop_path, 'w1280'),
      rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
      genres: m.genres.map((g) => g.name).slice(0, 3),
      castNames: (m.credits?.cast ?? []).sort((a, b) => a.order - b.order).slice(0, 5).map((c) => c.name),
      releaseDate: m.release_date ? new Date(m.release_date) : null,
      listed: true,
      syncedAt: new Date(),
    };
    const existing = await this.db.event.findUnique({ where: { externalId } });
    if (existing) {
      await this.db.event.update({ where: { id: existing.id }, data });
      return existing.id;
    }
    let slug = slugify(m.title);
    if (await this.db.event.findUnique({ where: { slug } })) slug = `${slug}-${m.id}`;
    const created = await this.db.event.create({
      data: { ...data, organizerId, slug, category: 'MOVIE', source: 'TMDB', externalId, posterHue: m.id % 360 },
    });
    return created.id;
  }

  /**
   * Fill empty future slots on every cinema screen. Each city gets its own programme:
   * the most popular films play more often, and films in the city's languages get extra slots.
   * Future shows of films that left cinemas (and have no bookings) are removed to free the screen.
   */
  private async scheduleShows(eventIds: string[], organizerId: string): Promise<number> {
    if (!eventIds.length) return 0;
    const rateCard = await this.db.rateCard.findFirst({ where: { organizerId }, orderBy: { publishedAt: 'asc' } });
    if (!rateCard) {
      this.log.warn('No published rate card for the cinema organizer — skipping showtimes');
      return 0;
    }
    const tiers = rateCard.tiers as Array<{ name: string; basePaise: number; sections: string[] }>;
    const now = Date.now();

    // Free screens held by movies that are no longer listed.
    await this.db.show.deleteMany({
      where: { startsAt: { gt: new Date(now) }, event: { category: 'MOVIE', listed: false }, bookings: { none: {} } },
    });

    const movies = await this.db.event.findMany({ where: { id: { in: eventIds } }, select: { id: true, language: true } });
    const byId = new Map(movies.map((m) => [m.id, m]));
    const ranked = eventIds.map((id) => byId.get(id)!).filter(Boolean);
    // Popularity weighting: top 8 ×3, next 12 ×2, the rest ×1.
    const base = ranked.flatMap((m, i) => Array(i < 8 ? 3 : i < 20 ? 2 : 1).fill(m.id) as string[]);

    const screens = await this.db.seatLayout.findMany({ where: { venue: { kind: 'CINEMA' } }, include: { venue: true }, orderBy: [{ venueId: 'asc' }, { name: 'asc' }] });
    let created = 0;

    for (let d = 0; d < DAYS_AHEAD; d++) {
      const ymd = new Date(now + d * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      for (const [si, screen] of screens.entries()) {
        const regional = ranked.filter((m) => CITY_LANGUAGE[screen.venue.city]?.includes(m.language ?? '')).flatMap((m) => [m.id, m.id]);
        const rotation = [...regional, ...base];
        for (const [ti, slot] of SLOTS.entries()) {
          const startsAt = new Date(`${ymd}T${slot}:00+05:30`);
          if (startsAt.getTime() < now + 30 * 60_000) continue; // too soon to sell
          const taken = await this.db.show.findFirst({ where: { layoutId: screen.id, startsAt } });
          if (taken) continue;
          const eventId = rotation[(si * 7 + ti * 3 + d * 11) % rotation.length]!;
          await this.db.show.create({
            data: {
              eventId,
              layoutId: screen.id,
              startsAt,
              onSaleAt: new Date(now),
              tiersPublishedAt: rateCard.publishedAt,
              maxPerUser: 10,
              tiers: { create: tiers.map((t, i) => ({ name: t.name, basePaise: t.basePaise, sections: t.sections, sortOrder: i })) },
            },
          });
          created++;
        }
      }
    }
    return created;
  }

  /** Admin view: every movie that came from TMDB. */
  async movies() {
    const rows = await this.db.event.findMany({
      where: { category: 'MOVIE' },
      include: { _count: { select: { shows: { where: { startsAt: { gt: new Date() } } } } } },
      orderBy: [{ listed: 'desc' }, { syncedAt: 'desc' }],
    });
    return rows.map((e) => ({
      id: e.id, title: e.title, slug: e.slug, source: e.source, listed: e.listed, rating: e.rating, language: e.language,
      certificate: e.certificate, posterUrl: e.posterUrl, upcomingShows: e._count.shows, syncedAt: e.syncedAt?.toISOString() ?? null,
    }));
  }
}
