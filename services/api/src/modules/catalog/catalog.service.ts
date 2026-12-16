import { Injectable } from '@nestjs/common';
import type { Category, EventDetail, EventSummary } from '@fairseat/contracts';
import { Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { PricingService } from '../pricing/pricing.service';

const showInclude = { tiers: true, layout: { include: { venue: true } } } as const;

/** Listing and event pages. Every price returned is the all-in price. */
@Injectable()
export class CatalogService {
  constructor(
    private readonly db: PrismaService,
    private readonly pricing: PricingService,
  ) {}

  async list(filter: { category?: string; city?: string; q?: string }): Promise<EventSummary[]> {
    const events = await this.db.event.findMany({
      where: {
        listed: true,
        ...(filter.category ? { category: filter.category as Category } : {}),
        ...(filter.q ? { title: { contains: filter.q, mode: 'insensitive' } } : {}),
        shows: { some: { startsAt: { gt: new Date() }, ...(filter.city ? { layout: { venue: { city: filter.city } } } : {}) } },
      },
      include: {
        shows: {
          where: { startsAt: { gt: new Date() }, ...(filter.city ? { layout: { venue: { city: filter.city } } } : {}) },
          include: showInclude,
          orderBy: { startsAt: 'asc' },
        },
      },
      orderBy: [{ rating: { sort: 'desc', nulls: 'last' } }, { createdAt: 'asc' }],
    });
    return events.map((e) => {
      const next = e.shows[0];
      const prices = e.shows.flatMap((s) => s.tiers.map((t) => this.pricing.price(t.basePaise).allInPaise));
      return {
        id: e.id,
        slug: e.slug,
        title: e.title,
        category: e.category,
        language: e.language,
        durationMin: e.durationMin,
        certificate: e.certificate,
        posterHue: e.posterHue,
        posterUrl: e.posterUrl,
        backdropUrl: e.backdropUrl,
        rating: e.rating,
        genres: e.genres,
        source: e.source,
        city: next?.layout.venue.city ?? '',
        venueName: next?.layout.venue.name ?? '',
        nextShowAt: next?.startsAt.toISOString() ?? null,
        fromAllInPaise: prices.length ? Math.min(...prices) : null,
        usesWaitingRoom: e.shows.some((s) => s.usesWaitingRoom),
      };
    });
  }

  async detail(slug: string, city?: string): Promise<EventDetail> {
    const e = await this.db.event.findUnique({
      where: { slug },
      include: {
        organizer: true,
        shows: {
          where: { startsAt: { gt: new Date() }, ...(city ? { layout: { venue: { city } } } : {}) },
          include: showInclude,
          orderBy: { startsAt: 'asc' },
        },
      },
    });
    if (!e) throw Errors.notFound('Event');
    const sold = await this.pricing.soldBySection(e.shows.map((s) => s.id));
    const shows = await Promise.all(e.shows.map((s) => this.pricing.showView(s, sold.get(s.id) ?? new Map())));
    const next = e.shows[0];
    return {
      id: e.id,
      slug: e.slug,
      title: e.title,
      category: e.category,
      language: e.language,
      durationMin: e.durationMin,
      certificate: e.certificate,
      posterHue: e.posterHue,
      posterUrl: e.posterUrl,
      backdropUrl: e.backdropUrl,
      rating: e.rating,
      genres: e.genres,
      source: e.source,
      castNames: e.castNames,
      releaseDate: e.releaseDate?.toISOString() ?? null,
      description: e.description,
      organizerName: e.organizer.name,
      city: next?.layout.venue.city ?? '',
      venueName: next?.layout.venue.name ?? '',
      nextShowAt: next?.startsAt.toISOString() ?? null,
      fromAllInPaise: shows.length ? Math.min(...shows.map((s) => s.fromAllInPaise)) : null,
      usesWaitingRoom: e.shows.some((s) => s.usesWaitingRoom),
      shows,
    };
  }
}
