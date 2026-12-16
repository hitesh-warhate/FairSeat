import { Injectable, Logger } from '@nestjs/common';
import type { BookingView, WaitlistView } from '@fairseat/contracts';
import { resaleSellerFee } from '@fairseat/pricing';
import { DomainError, Errors } from '../../common/errors';
import { env } from '../../config/env';
import { isUniqueViolation, PrismaService } from '../../infra/prisma.service';
import { BookingsService } from '../bookings/bookings.service';
import { PaymentsService } from '../payments/payments.service';
import { PricingService } from '../pricing/pricing.service';

/**
 * Face-value resale + waiting list (P0). There is no resale price field anywhere: a returned ticket
 * is offered at exactly its face value to the next fan on the waiting list for that tier.
 * The seller gets face value back minus a small capped fee once the ticket is bought.
 * Fans who don't respond within 10 minutes lose the offer and it moves to the next fan.
 */
@Injectable()
export class ResaleService {
  private readonly log = new Logger(ResaleService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly bookings: BookingsService,
    private readonly payments: PaymentsService,
    private readonly pricing: PricingService,
  ) {}

  // ───────────── Sellers ─────────────

  async returnTicket(userId: string, ticketId: string) {
    const t = await this.db.ticket.findUnique({ where: { id: ticketId }, include: { show: true } });
    if (!t || t.holderId !== userId) throw Errors.notFound('Ticket');
    if (t.status !== 'ACTIVE') throw new DomainError('NOT_RETURNABLE', 'Only active tickets can be returned', 409);
    if (t.show.startsAt.getTime() < Date.now()) throw new DomainError('SHOW_STARTED', 'This show has already started', 409);

    await this.db.$transaction([
      this.db.resaleListing.upsert({
        where: { ticketId: t.id },
        update: { status: 'OPEN', sellerId: userId, facePaise: t.facePaise, sellerFeePaise: resaleSellerFee(t.facePaise), offeredToId: null, offerEntryId: null, offerExpiresAt: null, soldAt: null, createdAt: new Date() },
        create: { ticketId: t.id, showId: t.showId, tierId: t.tierId, sellerId: userId, facePaise: t.facePaise, sellerFeePaise: resaleSellerFee(t.facePaise) },
      }),
      this.db.ticket.update({ where: { id: t.id }, data: { status: 'LISTED' } }),
    ]);
    await this.matchTier(t.showId, t.tierId);
    return { listed: true, facePaise: t.facePaise, sellerFeePaise: resaleSellerFee(t.facePaise), youGetBackPaise: t.facePaise - resaleSellerFee(t.facePaise) };
  }

  async cancelReturn(userId: string, ticketId: string) {
    const l = await this.db.resaleListing.findUnique({ where: { ticketId } });
    if (!l || l.sellerId !== userId) throw Errors.notFound('Listing');
    if (l.status !== 'OPEN') throw new DomainError('OFFER_IN_PROGRESS', 'A fan from the waiting list is buying this ticket right now', 409);
    await this.db.$transaction([
      this.db.resaleListing.update({ where: { id: l.id }, data: { status: 'CANCELLED' } }),
      this.db.ticket.update({ where: { id: ticketId }, data: { status: 'ACTIVE' } }),
    ]);
    return { cancelled: true };
  }

  // ───────────── Waiting list ─────────────

  async join(userId: string, showId: string, tierId: string) {
    const tier = await this.db.priceTier.findUnique({ where: { id: tierId } });
    if (!tier || tier.showId !== showId) throw Errors.notFound('Tier');
    try {
      await this.db.waitlistEntry.create({ data: { showId, userId, tierId } });
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      await this.db.waitlistEntry.updateMany({
        where: { showId, userId, tierId, status: { in: ['CANCELLED', 'FULFILLED'] } },
        data: { status: 'WAITING', createdAt: new Date() },
      });
    }
    await this.matchTier(showId, tierId);
    return this.mine(userId);
  }

  async leave(userId: string, entryId: string) {
    const e = await this.db.waitlistEntry.findUnique({ where: { id: entryId } });
    if (!e || e.userId !== userId) throw Errors.notFound('Waiting-list entry');
    await this.db.waitlistEntry.update({ where: { id: e.id }, data: { status: 'CANCELLED' } });
    if (e.status === 'OFFERED') await this.releaseOffer(e.id);
    return { left: true };
  }

  async mine(userId: string): Promise<WaitlistView[]> {
    const entries = await this.db.waitlistEntry.findMany({
      where: { userId, status: { in: ['WAITING', 'OFFERED'] } },
      include: { show: { include: { event: true, tiers: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return Promise.all(
      entries.map(async (e) => {
        const tier = e.show.tiers.find((t) => t.id === e.tierId);
        const ahead = await this.db.waitlistEntry.count({ where: { showId: e.showId, tierId: e.tierId, status: 'WAITING', createdAt: { lt: e.createdAt } } });
        const listing = e.status === 'OFFERED' ? await this.db.resaleListing.findFirst({ where: { offerEntryId: e.id, status: 'OFFERED' } }) : null;
        const ticket = listing ? await this.db.ticket.findUnique({ where: { id: listing.ticketId } }) : null;
        return {
          id: e.id,
          showId: e.showId,
          eventTitle: e.show.event.title,
          eventSlug: e.show.event.slug,
          startsAt: e.show.startsAt.toISOString(),
          tierId: e.tierId,
          tierName: tier?.name ?? '',
          facePaise: listing?.facePaise ?? (tier ? this.pricing.price(tier.basePaise).allInPaise : 0),
          status: e.status as WaitlistView['status'],
          position: ahead + 1,
          offer: listing && ticket ? { listingId: listing.id, seatLabel: ticket.seatLabel, expiresAt: listing.offerExpiresAt!.toISOString() } : null,
        };
      }),
    );
  }

  /** Buy the offered ticket at face value. Creates a RESALE booking + payment order. */
  async acceptOffer(userId: string, listingId: string, idempotencyKey: string, attendeeName: string): Promise<BookingView> {
    const l = await this.db.resaleListing.findUnique({ where: { id: listingId } });
    if (!l || l.status !== 'OFFERED' || l.offeredToId !== userId || !l.offerExpiresAt || l.offerExpiresAt.getTime() < Date.now()) {
      throw new DomainError('OFFER_EXPIRED', 'This offer has expired', 410);
    }
    const existing = await this.db.booking.findFirst({ where: { resaleListingId: l.id, userId, status: 'PENDING_PAYMENT' } });
    if (existing) return this.bookings.view(existing.id, userId);

    const t = await this.db.ticket.findUniqueOrThrow({ where: { id: l.ticketId } });
    const booking = await this.db.booking.create({
      data: {
        userId, showId: l.showId, kind: 'RESALE', resaleListingId: l.id, allInPaise: l.facePaise, feePaise: 0,
        idempotencyKey, expiresAt: l.offerExpiresAt,
        items: { create: [{ seatId: t.seatId, seatLabel: t.seatLabel, tierId: t.tierId, tierName: t.tierName, attendeeName, basePaise: l.facePaise, allInPaise: l.facePaise }] },
      },
    });
    await this.payments.createOrder(booking.id, l.facePaise);
    return this.bookings.view(booking.id, userId);
  }

  // ───────────── Matching ─────────────

  /** Pair open listings with the longest-waiting fans for the same show + tier. */
  async matchTier(showId: string, tierId: string) {
    for (;;) {
      const listing = await this.db.resaleListing.findFirst({ where: { showId, tierId, status: 'OPEN' }, orderBy: { createdAt: 'asc' } });
      if (!listing) return;
      const entry = await this.db.waitlistEntry.findFirst({
        where: { showId, tierId, status: 'WAITING', userId: { not: listing.sellerId } },
        orderBy: { createdAt: 'asc' },
      });
      if (!entry) return;
      const offered = await this.db.resaleListing.updateMany({
        where: { id: listing.id, status: 'OPEN' },
        data: { status: 'OFFERED', offeredToId: entry.userId, offerEntryId: entry.id, offerExpiresAt: new Date(Date.now() + env.resaleOfferMinutes * 60_000) },
      });
      if (offered.count) {
        await this.db.waitlistEntry.update({ where: { id: entry.id }, data: { status: 'OFFERED' } });
        this.log.log(`Offered listing ${listing.id} to waiting fan ${entry.userId}`);
        // Production: WhatsApp / push notification to the fan here.
      }
    }
  }

  private async releaseOffer(entryId: string) {
    const l = await this.db.resaleListing.findFirst({ where: { offerEntryId: entryId, status: 'OFFERED' } });
    if (!l) return;
    await this.db.resaleListing.update({ where: { id: l.id }, data: { status: 'OPEN', offeredToId: null, offerEntryId: null, offerExpiresAt: null } });
    await this.matchTier(l.showId, l.tierId);
  }

  /** Job: offers nobody paid for in time go to the next fan in line. */
  async expireOffers() {
    const cutoff = new Date(Date.now() - env.paymentGraceSeconds * 1000);
    const stale = await this.db.resaleListing.findMany({ where: { status: 'OFFERED', offerExpiresAt: { lt: cutoff } } });
    for (const l of stale) {
      await this.db.waitlistEntry.updateMany({ where: { id: l.offerEntryId ?? '' }, data: { status: 'CANCELLED' } });
      await this.db.booking.updateMany({ where: { resaleListingId: l.id, status: 'PENDING_PAYMENT' }, data: { status: 'EXPIRED' } });
      await this.releaseOffer(l.offerEntryId ?? '');
    }
    return { expired: stale.length };
  }
}
