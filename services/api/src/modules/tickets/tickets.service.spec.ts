import { describe, expect, it, vi } from 'vitest';

const { server } = vi.hoisted(() => {
  const { generateKeyPairSync } = require('node:crypto') as typeof import('node:crypto');
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return {
    server: {
      pub: Buffer.from(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32)).toString('base64'),
      priv: Buffer.from(privateKey.export({ format: 'der', type: 'pkcs8' }).subarray(-32)).toString('base64'),
    },
  };
});

vi.mock('../../config/env', () => ({
  env: { ticketSigningPublicKey: server.pub, ticketSigningPrivateKey: server.priv },
}));
vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));

import { verifyCredential } from '@fairseat/ticket-token';
import { TicketsService } from './tickets.service';

describe('TicketsService', () => {
  const ticketRow = {
    id: 't1',
    holderId: 'u1',
    showId: 's1',
    seatLabel: 'A-1',
    tierName: 'Gold',
    holderName: 'Asha',
    facePaise: 500_00,
    status: 'ACTIVE',
    revision: 1,
    deviceKey: 'dev-pub-1',
    show: {
      startsAt: new Date('2027-03-01T18:00:00Z'),
      event: { title: 'Concert', slug: 'concert', posterHue: 120, posterUrl: null },
      layout: { venue: { name: 'Arena' } },
    },
  };

  it('returns signed credentials only when requested from the bound device', async () => {
    const db = {
      ticket: { findUnique: vi.fn().mockResolvedValue(ticketRow) },
      resaleListing: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const svc = new TicketsService(db as never);

    const boundView = await svc.one('u1', 't1', 'dev-pub-1');
    expect(boundView.boundToThisDevice).toBe(true);
    expect(boundView.credential).not.toBeNull();
    expect(verifyCredential(boundView.credential!, server.pub)).toBe(true);

    const otherView = await svc.one('u1', 't1', 'dev-pub-other');
    expect(otherView.boundToThisDevice).toBe(false);
    expect(otherView.credential).toBeNull();
  });

  it('requires fresh OTP verification before rebinding a ticket to a new browser', async () => {
    const db = {
      device: { findUnique: vi.fn().mockResolvedValue({ publicKey: 'dev-pub-2', userId: 'u1' }) },
      ticket: {
        findUnique: vi.fn().mockResolvedValue(ticketRow),
        update: vi.fn().mockResolvedValue({ ...ticketRow, deviceKey: 'dev-pub-2', revision: 2 }),
      },
      resaleListing: { findUnique: vi.fn().mockResolvedValue(null) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    const svc = new TicketsService(db as never);

    await expect(
      svc.bind('u1', 't1', 'dev-pub-2', { userId: 'u1', verifiedAt: Date.now() - 20 * 60_000 } as never),
    ).rejects.toMatchObject({ code: 'REVERIFY_REQUIRED' });

    const rebound = await svc.bind('u1', 't1', 'dev-pub-2', { userId: 'u1', verifiedAt: Date.now() } as never);
    expect(rebound.revision).toBe(2);
    expect(db.auditLog.create).toHaveBeenCalledWith({
      data: { actorId: 'u1', action: 'TICKET_REBOUND', entity: 'Ticket', entityId: 't1' },
    });
  });
});
