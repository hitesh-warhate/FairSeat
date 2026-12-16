import { Injectable } from '@nestjs/common';
import type { BookingView } from '@fairseat/contracts';
import { DomainError, Errors } from '../../common/errors';
import { env } from '../../config/env';
import { isUniqueViolation, PrismaService } from '../../infra/prisma.service';
import { PaymentsService } from '../payments/payments.service';
import { PricingService } from '../pricing/pricing.service';
import { SeatLocksService } from '../seat-locks/seat-locks.service';

const bookingInclude = {
  items: true,
  payments: { orderBy: { createdAt: 'desc' as const } },
  show: { include: { event: true, layout: { include: { venue: true } } } },
};

/**
 * Bookings (P0). A booking is created from a live seat hold with an idempotency key, so a double
 * click or a retried request never creates two bookings or two payments.
 */
@Injectable()
export class BookingsService {
  constructor(
    private readonly db: PrismaService,
    private readonly locks: SeatLocksService,
    private readonly payments: PaymentsService,
    private readonly pricing: PricingService,
  ) {}

  async create(userId: string, holdId: string, idempotencyKey: string, attendeeNames: string[]): Promise<BookingView> {
    const existing = await this.db.booking.findUnique({ where: { idempotencyKey } });
    if (existing) {
      if (existing.userId !== userId) throw Errors.forbidden();
      return this.view(existing.id, userId);
    }

    const hold = await this.locks.get(holdId);
    if (!hold || hold.userId !== userId) throw Errors.holdExpired();
    if (attendeeNames.length !== hold.seats.length) {
      throw new DomainError('VALIDATION', 'Enter one attendee name per ticket', 400);
    }

    // One pending booking per hold: re-use it if the fan comes back to checkout.
    const pending = await this.db.booking.findFirst({ where: { holdId, status: 'PENDING_PAYMENT' } });
    if (pending) return this.view(pending.id, userId);

    const lines = hold.seats.map((s, i) => ({ seat: s, price: this.pricing.price(s.basePaise), name: attendeeNames[i]! }));
    const total = lines.reduce((t, l) => t + l.price.allInPaise, 0);
    const fees = lines.reduce((t, l) => t + l.price.feePaise + l.price.feeTaxPaise, 0);

    try {
      const booking = await this.db.booking.create({
        data: {
          userId,
          showId: hold.showId,
          holdId,
          allInPaise: total,
          feePaise: fees,
          idempotencyKey,
          expiresAt: new Date(hold.expiresAt),
          items: {
            create: lines.map((l) => ({
              seatId: l.seat.id, seatLabel: l.seat.label, tierId: l.seat.tierId, tierName: l.seat.tierName,
              attendeeName: l.name, basePaise: l.seat.basePaise, allInPaise: l.price.allInPaise,
            })),
          },
        },
      });
      await this.payments.createOrder(booking.id, total);
      return this.view(booking.id, userId);
    } catch (e) {
      if (isUniqueViolation(e)) return this.view((await this.db.booking.findUniqueOrThrow({ where: { idempotencyKey } })).id, userId);
      throw e;
    }
  }

  async view(bookingId: string, userId: string): Promise<BookingView> {
    const b = await this.db.booking.findUnique({ where: { id: bookingId }, include: bookingInclude });
    if (!b || b.userId !== userId) throw Errors.notFound('Booking');
    const payment = b.payments[0];
    const tickets = b.status === 'CONFIRMED' ? await this.db.ticket.findMany({ where: { bookingId: b.id }, select: { id: true } }) : [];
    return {
      id: b.id,
      kind: b.kind,
      status: b.status,
      showId: b.showId,
      eventTitle: b.show.event.title,
      startsAt: b.show.startsAt.toISOString(),
      venueName: b.show.layout.venue.name,
      allInPaise: b.allInPaise,
      expiresAt: b.expiresAt.toISOString(),
      items: b.items.map((i) => ({ seatLabel: i.seatLabel, tierName: i.tierName, attendeeName: i.attendeeName, allInPaise: i.allInPaise })),
      payment: payment && b.status === 'PENDING_PAYMENT' ? this.payments.intentFor(payment) : null,
      ticketIds: tickets.map((t) => t.id),
    };
  }

  async mine(userId: string) {
    const rows = await this.db.booking.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50, select: { id: true } });
    return Promise.all(rows.map((r) => this.view(r.id, userId)));
  }

  /** Job: mark unpaid bookings whose hold has run out as EXPIRED (seats were already freed by Redis TTL). */
  async expirePending() {
    const cutoff = new Date(Date.now() - env.paymentGraceSeconds * 1000);
    const r = await this.db.booking.updateMany({ where: { status: 'PENDING_PAYMENT', expiresAt: { lt: cutoff } }, data: { status: 'EXPIRED' } });
    return { expired: r.count };
  }
}
