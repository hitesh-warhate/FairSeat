import { describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env', () => ({
  env: { ticketSigningPublicKey: 'server-pub-b64' },
}));
vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));
vi.mock('../organizer/organizer-access.service', () => ({
  OrganizerAccessService: class {},
}));

import { ScannerSyncService } from './scanner-sync.service';

describe('ScannerSyncService', () => {
  it('syncs server public key, ticket revisions (-1 for REVOKED), and used ticket IDs', async () => {
    const db = {
      ticket: {
        findMany: vi.fn().mockResolvedValue([
          { id: 't1', revision: 2, status: 'ACTIVE' },
          { id: 't2', revision: 1, status: 'USED' },
          { id: 't3', revision: 3, status: 'REVOKED' },
        ]),
      },
    };
    const access = {
      assertShow: vi.fn().mockResolvedValue({
        id: 's1',
        startsAt: new Date('2027-03-01T18:00:00Z'),
        event: { title: 'Arena Live' },
      }),
    };

    const svc = new ScannerSyncService(db as never, access as never);
    const data = await svc.sync('org-user', 's1');

    expect(data.serverPublicKey).toBe('server-pub-b64');
    expect(data.revisions).toEqual({ t1: 2, t2: 1, t3: -1 });
    expect(data.used).toEqual(['t2']);
  });

  it('stores offline scans, marks OK tickets USED, and cancels open resale listings', async () => {
    const db = {
      scan: { createMany: vi.fn().mockResolvedValue({ count: 2 }) },
      ticket: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      resaleListing: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    const access = { assertShow: vi.fn().mockResolvedValue({ id: 's1' }) };
    const svc = new ScannerSyncService(db as never, access as never);

    const res = await svc.upload('org-user', 's1', [
      { ticketId: 't1', result: 'OK', scannedAt: '2027-03-01T17:45:00Z', gate: 'G1' },
      { ticketId: 't2', result: 'REJECTED:REVOKED', scannedAt: '2027-03-01T17:46:00Z', gate: 'G1' },
    ]);

    expect(res).toEqual({ stored: 2, admitted: 1 });
    expect(db.ticket.updateMany).toHaveBeenCalledTimes(1);
    expect(db.resaleListing.updateMany).toHaveBeenCalledTimes(1);
  });
});
