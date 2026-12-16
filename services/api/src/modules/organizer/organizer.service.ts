import { Injectable } from '@nestjs/common';
import type { CreateEvent, CreateShow } from '@fairseat/contracts';
import { DomainError, Errors } from '../../common/errors';
import { env } from '../../config/env';
import { PrismaService } from '../../infra/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { QueueService } from '../queue/queue.service';
import { OrganizerAccessService } from './organizer-access.service';

const DAY_MS = 24 * 3600 * 1000;
const showInclude = { tiers: true, layout: { include: { venue: true } } } as const;

/**
 * Organizer self-serve (P1, needed from day one to list events). Event builder, show + tier setup
 * with the 24-hour tier publication rule, live sales, queue and waiting-list insight.
 */
@Injectable()
export class OrganizerService {
  constructor(
    private readonly db: PrismaService,
    private readonly access: OrganizerAccessService,
    private readonly pricing: PricingService,
    private readonly queue: QueueService,
  ) {}

  private async showStats(showId: string) {
    const [sold, revenue, refunds, waitlist, listings, queueLength] = await Promise.all([
      this.db.seatSale.count({ where: { showId } }),
      this.db.booking.aggregate({ where: { showId, status: 'CONFIRMED', kind: 'PRIMARY' }, _sum: { allInPaise: true, feePaise: true } }),
      this.db.payment.aggregate({ where: { booking: { showId }, refundedPaise: { gt: 0 } }, _sum: { refundedPaise: true } }),
      this.db.waitlistEntry.count({ where: { showId, status: { in: ['WAITING', 'OFFERED'] } } }),
      this.db.resaleListing.count({ where: { showId, status: { in: ['OPEN', 'OFFERED'] } } }),
      this.queue.length(showId),
    ]);
    return {
      sold,
      grossPaise: revenue._sum.allInPaise ?? 0,
      feesPaise: revenue._sum.feePaise ?? 0,
      refundedPaise: refunds._sum.refundedPaise ?? 0,
      waitlist,
      resaleListings: listings,
      queueLength,
    };
  }

  async overview(userId: string) {
    const orgIds = await this.access.organizerIds(userId);
    const shows = await this.db.show.findMany({
      where: { event: { organizerId: { in: orgIds } }, startsAt: { gt: new Date() } },
      include: { ...showInclude, event: true },
      orderBy: { startsAt: 'asc' },
    });
    const rows = await Promise.all(
      shows.map(async (s) => ({ show: await this.pricing.showView(s), eventTitle: s.event.title, eventId: s.eventId, stats: await this.showStats(s.id) })),
    );
    const totals = rows.reduce(
      (t, r) => ({ sold: t.sold + r.stats.sold, grossPaise: t.grossPaise + r.stats.grossPaise, waitlist: t.waitlist + r.stats.waitlist, queue: t.queue + r.stats.queueLength }),
      { sold: 0, grossPaise: 0, waitlist: 0, queue: 0 },
    );
    return { totals, upcoming: rows.slice(0, 12), onSaleSoon: rows.filter((r) => r.show.saleState === 'UPCOMING') };
  }

  async events(userId: string) {
    const orgIds = await this.access.organizerIds(userId);
    const events = await this.db.event.findMany({
      where: { organizerId: { in: orgIds } },
      include: { organizer: true, shows: { include: showInclude, orderBy: { startsAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return Promise.all(
      events.map(async (e) => {
        const capacity = (await Promise.all(e.shows.map((s) => this.pricing.showView(s)))).reduce((t, v) => t + v.tiers.reduce((a, b) => a + b.seatCount, 0), 0);
        const sold = await this.db.seatSale.count({ where: { showId: { in: e.shows.map((s) => s.id) } } });
        return {
          id: e.id, slug: e.slug, title: e.title, category: e.category, posterHue: e.posterHue, organizerName: e.organizer.name,
          showCount: e.shows.length, nextShowAt: e.shows.find((s) => s.startsAt > new Date())?.startsAt.toISOString() ?? null,
          sold, capacity,
        };
      }),
    );
  }

  async createEvent(userId: string, input: CreateEvent) {
    await this.access.assertOrganizer(userId, input.organizerId);
    const base = input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
    let slug = base;
    for (let i = 2; await this.db.event.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;
    const e = await this.db.event.create({
      data: { ...input, slug, posterHue: Math.floor(Math.random() * 360) },
    });
    await this.db.auditLog.create({ data: { actorId: userId, action: 'EVENT_CREATED', entity: 'Event', entityId: e.id } });
    return { id: e.id, slug: e.slug };
  }

  async event(userId: string, eventId: string) {
    await this.access.assertEvent(userId, eventId);
    const e = await this.db.event.findUniqueOrThrow({
      where: { id: eventId },
      include: { organizer: true, shows: { include: showInclude, orderBy: { startsAt: 'asc' } } },
    });
    const shows = await Promise.all(e.shows.map(async (s) => ({ ...(await this.pricing.showView(s)), stats: await this.showStats(s.id) })));
    return {
      id: e.id, slug: e.slug, title: e.title, category: e.category, description: e.description, language: e.language,
      durationMin: e.durationMin, posterHue: e.posterHue, organizerName: e.organizer.name, shows,
    };
  }

  async venues() {
    const venues = await this.db.venue.findMany({ include: { layouts: { include: { seats: { select: { section: true } } } } }, orderBy: { name: 'asc' } });
    return venues.map((v) => ({
      id: v.id, name: v.name, city: v.city, kind: v.kind,
      layouts: v.layouts.map((l) => {
        const counts = new Map<string, number>();
        for (const s of l.seats) counts.set(s.section, (counts.get(s.section) ?? 0) + 1);
        return { id: l.id, name: l.name, capacity: l.seats.length, sections: [...counts].map(([name, seats]) => ({ name, seats })) };
      }),
    }));
  }

  /**
   * Create a show. Tiers are published the moment the show is created, and the sale may only open
   * at least 24 hours later — fans always see every tier and its seat count before the sale.
   */
  async createShow(userId: string, eventId: string, input: CreateShow) {
    await this.access.assertEvent(userId, eventId);
    const onSaleAt = new Date(input.onSaleAt);
    const startsAt = new Date(input.startsAt);
    if (onSaleAt.getTime() - Date.now() < DAY_MS) throw Errors.tiersNotPublished();
    if (startsAt <= onSaleAt) throw new DomainError('VALIDATION', 'The show must start after the sale opens', 400);

    const layout = await this.db.seatLayout.findUnique({ where: { id: input.layoutId }, include: { seats: { select: { section: true } } } });
    if (!layout) throw Errors.notFound('Layout');
    const sections = new Set(layout.seats.map((s) => s.section));
    const assigned = input.tiers.flatMap((t) => t.sections);
    if (assigned.some((s) => !sections.has(s))) throw new DomainError('VALIDATION', 'A tier uses a section that is not in this layout', 400);
    if (new Set(assigned).size !== assigned.length) throw new DomainError('VALIDATION', 'Each section can belong to only one tier', 400);

    const show = await this.db.show.create({
      data: {
        eventId, layoutId: input.layoutId, startsAt, onSaleAt, tiersPublishedAt: new Date(),
        usesWaitingRoom: input.usesWaitingRoom, maxPerUser: input.maxPerUser, admitPerSecond: input.admitPerSecond,
        tiers: { create: input.tiers.map((t, i) => ({ ...t, sortOrder: i })) },
      },
    });
    await this.db.auditLog.create({ data: { actorId: userId, action: 'SHOW_CREATED_TIERS_PUBLISHED', entity: 'Show', entityId: show.id } });
    return { id: show.id };
  }

  async live(userId: string, showId: string) {
    await this.access.assertShow(userId, showId);
    const s = await this.db.show.findUniqueOrThrow({ where: { id: showId }, include: { ...showInclude, event: true } });
    const view = await this.pricing.showView(s);
    const waitByTier = await this.db.waitlistEntry.groupBy({ by: ['tierId'], where: { showId, status: { in: ['WAITING', 'OFFERED'] } }, _count: { _all: true } });
    const recent = await this.db.booking.findMany({
      where: { showId, status: { in: ['CONFIRMED', 'REFUNDED', 'EXPIRED'] } },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });
    return {
      show: { ...view, eventTitle: s.event.title, eventId: s.eventId },
      stats: await this.showStats(showId),
      tiers: view.tiers.map((t) => ({ ...t, sold: t.seatCount - t.available, waiting: waitByTier.find((w) => w.tierId === t.id)?._count._all ?? 0 })),
      recent: recent.map((b) => ({
        id: b.id, status: b.status, kind: b.kind, createdAt: b.createdAt.toISOString(), allInPaise: b.allInPaise,
        seats: b.items.map((i) => i.seatLabel), tickets: b.items.length,
      })),
    };
  }

  // ── Demo helpers (disabled in production) ──
  private assertDemo() {
    if (env.isProduction) throw Errors.forbidden();
  }

  async restartOnSale(userId: string, showId: string, minutes: number) {
    this.assertDemo();
    await this.access.assertShow(userId, showId);
    await this.db.show.update({
      where: { id: showId },
      data: { onSaleAt: new Date(Date.now() + minutes * 60_000), tiersPublishedAt: new Date(Date.now() - 2 * DAY_MS) },
    });
    await this.queue.reset(showId);
    return { onSaleAt: new Date(Date.now() + minutes * 60_000).toISOString() };
  }

  async simulateCrowd(userId: string, showId: string, count: number) {
    this.assertDemo();
    await this.access.assertShow(userId, showId);
    return this.queue.simulateCrowd(showId, count);
  }
}
