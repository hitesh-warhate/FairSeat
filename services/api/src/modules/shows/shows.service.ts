import { Injectable } from '@nestjs/common';
import type { SeatMapView, SeatState } from '@fairseat/contracts';
import { Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { SeatLocksService } from '../seat-locks/seat-locks.service';

/** Show pages and live seat maps (sold from Postgres, held from Redis). */
@Injectable()
export class ShowsService {
  constructor(
    private readonly db: PrismaService,
    private readonly pricing: PricingService,
    private readonly locks: SeatLocksService,
  ) {}

  async seatMap(showId: string, userId: string | null): Promise<SeatMapView> {
    const show = await this.db.show.findUnique({
      where: { id: showId },
      include: { tiers: true, event: true, layout: { include: { venue: true, seats: { orderBy: [{ y: 'asc' }, { x: 'asc' }] } } } },
    });
    if (!show) throw Errors.notFound('Show');

    const seatIds = show.layout.seats.map((s) => s.id);
    const [sold, held, yourHold, owned] = await Promise.all([
      this.db.seatSale.findMany({ where: { showId }, select: { seatId: true } }),
      this.locks.heldSeats(showId, seatIds),
      userId ? this.locks.currentHold(userId, showId) : null,
      userId ? this.db.ticket.count({ where: { showId, holderId: userId, status: { in: ['ACTIVE', 'LISTED', 'USED'] } } }) : 0,
    ]);
    const soldSet = new Set(sold.map((s) => s.seatId));
    const tierBySection = new Map(show.tiers.flatMap((t) => t.sections.map((sec) => [sec, t.id] as const)));

    const seats = show.layout.seats.map((s) => {
      let state: SeatState = 'AVAILABLE';
      if (soldSet.has(s.id)) state = 'SOLD';
      else if (held.has(s.id)) state = yourHold && held.get(s.id) === yourHold.holdId ? 'MINE' : 'HELD';
      return {
        id: s.id, label: s.label, row: s.row, number: s.number, section: s.section, x: s.x, y: s.y,
        isAccessible: s.isAccessible, tierId: tierBySection.get(s.section) ?? null, state,
      };
    });

    const view = await this.pricing.showView(show);
    return {
      show: { ...view, eventTitle: show.event.title, eventSlug: show.event.slug },
      seats,
      yourHold: yourHold ? this.locks.view(yourHold) : null,
      ticketsYouOwn: owned,
    };
  }
}
