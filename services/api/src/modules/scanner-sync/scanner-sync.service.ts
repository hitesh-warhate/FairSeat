import { Injectable } from '@nestjs/common';
import { env } from '../../config/env';
import { PrismaService } from '../../infra/prisma.service';
import { OrganizerAccessService } from '../organizer/organizer-access.service';

/**
 * Gate scanner sync (P0 for doors). Before doors open, each scanner downloads:
 *   - the FairSeat server public key (to check ticket signatures offline),
 *   - every ticket's current revision (older revisions = transferred / resold copies → rejected),
 *   - tickets already used (to block re-entry across gates).
 * Scans made offline are uploaded later and mark tickets USED.
 */
@Injectable()
export class ScannerSyncService {
  constructor(
    private readonly db: PrismaService,
    private readonly access: OrganizerAccessService,
  ) {}

  async shows(userId: string) {
    const orgIds = await this.access.organizerIds(userId);
    const shows = await this.db.show.findMany({
      where: { event: { organizerId: { in: orgIds } }, startsAt: { gt: new Date(Date.now() - 12 * 3600_000) } },
      include: { event: true, layout: { include: { venue: true } } },
      orderBy: { startsAt: 'asc' },
      take: 50,
    });
    return Promise.all(
      shows.map(async (s) => ({
        id: s.id,
        eventTitle: s.event.title,
        startsAt: s.startsAt.toISOString(),
        venueName: s.layout.venue.name,
        ticketCount: await this.db.ticket.count({ where: { showId: s.id, status: { in: ['ACTIVE', 'LISTED', 'USED'] } } }),
      })),
    );
  }

  async sync(userId: string, showId: string) {
    const s = await this.access.assertShow(userId, showId);
    const tickets = await this.db.ticket.findMany({ where: { showId }, select: { id: true, revision: true, status: true } });
    const revisions: Record<string, number> = {};
    const used: string[] = [];
    for (const t of tickets) {
      revisions[t.id] = t.status === 'REVOKED' ? -1 : t.revision;
      if (t.status === 'USED') used.push(t.id);
    }
    return {
      show: { id: s.id, eventTitle: s.event.title, startsAt: s.startsAt.toISOString() },
      serverPublicKey: env.ticketSigningPublicKey,
      revisions,
      used,
      syncedAt: new Date().toISOString(),
    };
  }

  async upload(userId: string, showId: string, scans: Array<{ ticketId: string; result: string; scannedAt: string; gate: string }>) {
    await this.access.assertShow(userId, showId);
    if (!scans.length) return { stored: 0 };
    await this.db.scan.createMany({ data: scans.map((s) => ({ ...s, showId, scannedAt: new Date(s.scannedAt) })) });
    const ok = scans.filter((s) => s.result === 'OK');
    for (const s of ok) {
      await this.db.ticket.updateMany({ where: { id: s.ticketId, showId, status: { in: ['ACTIVE', 'LISTED'] } }, data: { status: 'USED', usedAt: new Date(s.scannedAt) } });
      // A used ticket can no longer be resold.
      await this.db.resaleListing.updateMany({ where: { ticketId: s.ticketId, status: 'OPEN' }, data: { status: 'CANCELLED' } });
    }
    return { stored: scans.length, admitted: ok.length };
  }
}
