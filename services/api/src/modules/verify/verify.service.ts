import { Injectable } from '@nestjs/common';
import type { VerifyView } from '@fairseat/contracts';
import { decodeQr, VERIFY_MESSAGES, verifyAtGate } from '@fairseat/ticket-token';
import { env } from '../../config/env';
import { PrismaService } from '../../infra/prisma.service';
import { BotShieldService } from '../bot-shield/bot-shield.service';

const mask = (name: string) =>
  name
    .split(' ')
    .map((p) => (p.length <= 1 ? p : p[0] + '•'.repeat(Math.min(p.length - 1, 5))))
    .join(' ');

/**
 * Public "verify a ticket" check (P0). Anyone can paste or scan a FairSeat code before paying a
 * stranger. It confirms the ticket was issued by FairSeat, is the current copy (not transferred or
 * resold since), and hasn't been used. It never reveals the holder's full name.
 */
@Injectable()
export class VerifyService {
  constructor(
    private readonly db: PrismaService,
    private readonly shield: BotShieldService,
  ) {}

  async verify(code: string, ip: string): Promise<VerifyView> {
    await this.shield.limit(`verify:${ip}`, 60, 60);
    const payload = decodeQr(code.trim());
    if (!payload) return { valid: false, reason: 'MALFORMED', message: VERIFY_MESSAGES.MALFORMED, ticket: null };

    const ticket = await this.db.ticket.findUnique({ where: { id: payload.signed.credential.ticketId } });
    const r = verifyAtGate(payload, {
      serverPublicKeyB64: env.ticketSigningPublicKey,
      currentRevision: ticket ? { [ticket.id]: ticket.revision } : {},
      credentialOnly: true,
    });
    const c = payload.signed.credential;
    const summary = { eventTitle: c.showTitle, startsAt: c.startsAt, seatLabel: c.seatLabel ?? 'General admission', holderNameMasked: mask(c.holderName) };

    if (!r.ok) return { valid: false, reason: r.reason, message: VERIFY_MESSAGES[r.reason], ticket: r.reason === 'BAD_SERVER_SIG' ? null : { ...summary, status: 'REVOKED' } };
    if (!ticket) return { valid: false, reason: 'REVOKED', message: VERIFY_MESSAGES.REVOKED, ticket: { ...summary, status: 'UNKNOWN' } };
    if (ticket.status === 'USED') return { valid: false, reason: 'ALREADY_SCANNED', message: VERIFY_MESSAGES.ALREADY_SCANNED, ticket: { ...summary, status: 'USED' } };

    return {
      valid: true,
      reason: null,
      message: 'Genuine FairSeat ticket. Remember: tickets can only change hands through FairSeat transfer or the face-value waiting list.',
      ticket: { ...summary, status: ticket.status },
    };
  }

  async reportFakeSite(url: string, note: string | undefined) {
    await this.db.brandAbuseReport.create({ data: { url, note, source: 'FAN_REPORT' } });
    return { received: true };
  }
}
