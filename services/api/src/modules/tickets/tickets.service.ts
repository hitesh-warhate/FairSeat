import { Injectable } from '@nestjs/common';
import type { TicketView } from '@fairseat/contracts';
import { Prisma } from '@fairseat/db';
import { signCredential, type SignedCredential } from '@fairseat/ticket-token';
import type { Session } from '../../common/auth';
import { env } from '../../config/env';
import { DomainError, Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';

type TicketRow = Prisma.TicketGetPayload<{ include: { show: { include: { event: true; layout: { include: { venue: true } } } } } }>;
const ticketInclude = { show: { include: { event: true, layout: { include: { venue: true } } } } } as const;

/** Re-binding a ticket to a new browser requires an OTP verified in the last 10 minutes. */
const REBIND_WINDOW_MS = 10 * 60_000;

/**
 * Named, device-bound, rotating QR tickets (P0).
 * The server signs a credential (holder name, seat, revision, bound browser key) with Ed25519.
 * The browser adds a fresh signature every 20 s, so screenshots and forged PDFs fail at the gate.
 */
@Injectable()
export class TicketsService {
  constructor(private readonly db: PrismaService) {}

  get serverPublicKey() {
    return env.ticketSigningPublicKey;
  }

  credential(t: TicketRow): SignedCredential | null {
    if (!t.deviceKey) return null;
    return signCredential(
      {
        v: 1,
        ticketId: t.id,
        showId: t.showId,
        showTitle: t.show.event.title,
        startsAt: t.show.startsAt.toISOString(),
        seatLabel: t.seatLabel,
        holderName: t.holderName,
        devicePublicKey: t.deviceKey,
        issuedAt: Math.floor(Date.now() / 1000),
        revision: t.revision,
      },
      env.ticketSigningPrivateKey,
    );
  }

  private async view(t: TicketRow, deviceKey: string | null): Promise<TicketView> {
    const listing = await this.db.resaleListing.findUnique({ where: { ticketId: t.id } });
    const mine = !!deviceKey && t.deviceKey === deviceKey;
    return {
      id: t.id,
      status: t.status,
      showId: t.showId,
      eventTitle: t.show.event.title,
      eventSlug: t.show.event.slug,
      posterHue: t.show.event.posterHue,
      posterUrl: t.show.event.posterUrl,
      startsAt: t.show.startsAt.toISOString(),
      venueName: t.show.layout.venue.name,
      seatLabel: t.seatLabel,
      tierName: t.tierName,
      holderName: t.holderName,
      facePaise: t.facePaise,
      revision: t.revision,
      boundToThisDevice: t.deviceKey ? mine : null,
      // The signed credential is only ever handed to the browser it is bound to.
      credential: mine ? this.credential(t) : null,
      resale: listing && listing.status !== 'CANCELLED' && listing.sellerId === t.holderId
        ? { listingId: listing.id, status: listing.status, sellerFeePaise: listing.sellerFeePaise }
        : null,
    };
  }

  async mine(userId: string, deviceKey: string | null): Promise<TicketView[]> {
    const rows = await this.db.ticket.findMany({
      where: { holderId: userId, status: { in: ['ACTIVE', 'LISTED', 'USED'] } },
      include: ticketInclude,
      orderBy: [{ show: { startsAt: 'asc' } }, { seatLabel: 'asc' }],
    });
    return Promise.all(rows.map((t) => this.view(t, deviceKey)));
  }

  async one(userId: string, ticketId: string, deviceKey: string | null): Promise<TicketView> {
    const t = await this.db.ticket.findUnique({ where: { id: ticketId }, include: ticketInclude });
    if (!t || t.holderId !== userId) throw Errors.notFound('Ticket');
    return this.view(t, deviceKey);
  }

  /**
   * Bind a ticket to the calling browser. First open binds automatically; moving to a different
   * browser needs a fresh OTP and bumps the revision, which revokes the copy on the old device.
   */
  async bind(userId: string, ticketId: string, deviceKey: string | null, session: Session): Promise<TicketView> {
    if (!deviceKey) throw new DomainError('NO_DEVICE_KEY', 'This browser has no ticket key yet. Reload the page', 400);
    const device = await this.db.device.findUnique({ where: { publicKey: deviceKey } });
    if (!device || device.userId !== userId) throw new DomainError('DEVICE_NOT_REGISTERED', 'Register this browser first', 400);

    const t = await this.db.ticket.findUnique({ where: { id: ticketId }, include: ticketInclude });
    if (!t || t.holderId !== userId) throw Errors.notFound('Ticket');
    if (t.deviceKey === deviceKey) return this.view(t, deviceKey);

    if (t.deviceKey) {
      if (Date.now() - session.verifiedAt > REBIND_WINDOW_MS) {
        throw new DomainError('REVERIFY_REQUIRED', 'For your security, sign in again with an OTP to move this ticket to this device', 403);
      }
    }
    const updated = await this.db.ticket.update({
      where: { id: t.id },
      data: { deviceKey, revision: t.deviceKey ? { increment: 1 } : undefined },
      include: ticketInclude,
    });
    await this.db.auditLog.create({ data: { actorId: userId, action: t.deviceKey ? 'TICKET_REBOUND' : 'TICKET_BOUND', entity: 'Ticket', entityId: t.id } });
    return this.view(updated, deviceKey);
  }
}
