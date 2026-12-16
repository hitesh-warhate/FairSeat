import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env';
import { isUniqueViolation, PrismaService } from '../../infra/prisma.service';
import { PaymentsService } from '../payments/payments.service';
import { SeatLocksService } from '../seat-locks/seat-locks.service';

type Outcome = { result: 'CONFIRMED' | 'REFUNDED' | 'ALREADY_PROCESSED'; reason?: string; bookingId: string };

/**
 * Turns a captured payment into tickets — or into a refund. Zero double bookings, zero lost payments.
 *
 *  PRIMARY: hold still valid → insert SeatSale rows (PK = showId+seatId) + tickets in ONE transaction.
 *           Hold expired, or a seat already sold → automatic full refund.
 *  RESALE:  offer still valid → move the ticket to the buyer (revision + 1 revokes the seller's copy),
 *           refund the seller face value minus the capped resale fee.
 *
 * Idempotent: a payment that is already CAPTURED/REFUNDED is never processed twice (webhook retries).
 */
@Injectable()
export class FulfilmentService {
  private readonly log = new Logger(FulfilmentService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly payments: PaymentsService,
    private readonly locks: SeatLocksService,
  ) {}

  async onCaptured(orderId: string, providerPaymentId: string): Promise<Outcome> {
    // Claim the payment exactly once.
    const claimed = await this.db.payment.updateMany({
      where: { providerOrderId: orderId, status: { in: ['CREATED', 'FAILED'] } },
      data: { status: 'CAPTURED', providerPaymentId, capturedAt: new Date() },
    });
    const payment = await this.db.payment.findUniqueOrThrow({ where: { providerOrderId: orderId } });
    if (claimed.count === 0) return { result: 'ALREADY_PROCESSED', bookingId: payment.bookingId };

    const booking = await this.db.booking.findUniqueOrThrow({ where: { id: payment.bookingId }, include: { items: true, show: true } });
    const graceMs = env.paymentGraceSeconds * 1000;

    const refundAll = async (reason: string, status: 'EXPIRED' | 'REFUNDED' = 'REFUNDED') => {
      await this.db.booking.update({ where: { id: booking.id }, data: { status } });
      await this.payments.refund(payment.id, payment.amountPaise, reason);
      this.log.warn(`Booking ${booking.id} refunded: ${reason}`);
      return { result: 'REFUNDED' as const, reason, bookingId: booking.id };
    };

    if (booking.status !== 'PENDING_PAYMENT' || Date.now() > booking.expiresAt.getTime() + graceMs) {
      return refundAll('HOLD_EXPIRED', 'EXPIRED');
    }
    return booking.kind === 'PRIMARY' ? this.confirmPrimary(booking, refundAll) : this.confirmResale(booking, payment.id, refundAll);
  }

  private async confirmPrimary(
    booking: { id: string; userId: string; showId: string; holdId: string | null; items: Array<{ seatId: string; seatLabel: string; tierId: string; tierName: string; attendeeName: string; allInPaise: number }>; show: { maxPerUser: number } },
    refundAll: (reason: string) => Promise<Outcome>,
  ): Promise<Outcome> {
    // Per-ID limit enforced again at payment time.
    const owned = await this.db.ticket.count({ where: { showId: booking.showId, holderId: booking.userId, status: { in: ['ACTIVE', 'LISTED', 'USED'] } } });
    if (owned + booking.items.length > booking.show.maxPerUser) return refundAll('TICKET_LIMIT');

    try {
      await this.db.$transaction(async (tx) => {
        await tx.seatSale.createMany({ data: booking.items.map((i) => ({ showId: booking.showId, seatId: i.seatId, bookingId: booking.id })) });
        await tx.ticket.createMany({
          data: booking.items.map((i) => ({
            showId: booking.showId, bookingId: booking.id, seatId: i.seatId, seatLabel: i.seatLabel,
            tierId: i.tierId, tierName: i.tierName, holderId: booking.userId, holderName: i.attendeeName, facePaise: i.allInPaise,
          })),
        });
        await tx.booking.update({ where: { id: booking.id }, data: { status: 'CONFIRMED' } });
      });
    } catch (e) {
      if (isUniqueViolation(e)) return refundAll('SEAT_ALREADY_SOLD');
      throw e;
    }
    if (booking.holdId) await this.locks.release(booking.holdId);
    this.log.log(`Booking ${booking.id} confirmed (${booking.items.length} tickets)`);
    return { result: 'CONFIRMED', bookingId: booking.id };
  }

  private async confirmResale(
    booking: { id: string; userId: string; resaleListingId: string | null; items: Array<{ attendeeName: string }> },
    _paymentId: string,
    refundAll: (reason: string) => Promise<Outcome>,
  ): Promise<Outcome> {
    const listing = booking.resaleListingId ? await this.db.resaleListing.findUnique({ where: { id: booking.resaleListingId } }) : null;
    if (!listing || listing.status !== 'OFFERED' || listing.offeredToId !== booking.userId) return refundAll('OFFER_NO_LONGER_VALID');

    const ticket = await this.db.ticket.findUniqueOrThrow({ where: { id: listing.ticketId } });
    const sellerBookingId = ticket.bookingId;

    await this.db.$transaction([
      this.db.ticket.update({
        where: { id: ticket.id },
        data: {
          holderId: booking.userId, holderName: booking.items[0]?.attendeeName ?? 'Fan', bookingId: booking.id,
          revision: { increment: 1 }, deviceKey: null, status: 'ACTIVE',
        },
      }),
      this.db.resaleListing.update({ where: { id: listing.id }, data: { status: 'SOLD', soldAt: new Date() } }),
      this.db.waitlistEntry.updateMany({ where: { id: listing.offerEntryId ?? '' }, data: { status: 'FULFILLED' } }),
      this.db.booking.update({ where: { id: booking.id }, data: { status: 'CONFIRMED' } }),
      this.db.auditLog.create({ data: { actorId: booking.userId, action: 'RESALE_SOLD', entity: 'Ticket', entityId: ticket.id, data: { listingId: listing.id } } }),
    ]);

    // Pay the seller back: face value minus the capped fee, refunded to their original payment.
    const sellerPayment = await this.db.payment.findFirst({ where: { bookingId: sellerBookingId, status: { in: ['CAPTURED', 'REFUNDED'] } } });
    if (sellerPayment) await this.payments.refund(sellerPayment.id, listing.facePaise - listing.sellerFeePaise, 'RESOLD_AT_FACE_VALUE');
    this.log.log(`Resale ${listing.id} completed`);
    return { result: 'CONFIRMED', bookingId: booking.id };
  }
}
