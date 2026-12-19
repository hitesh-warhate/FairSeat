import { describe, expect, it, vi } from 'vitest';
import { buildRotatingPayload, encodeQr, signCredential, type TicketCredential } from '@fairseat/ticket-token';

const { server, device } = vi.hoisted(() => {
  const { generateKeyPairSync: gen, sign: edSign } = require('node:crypto') as typeof import('node:crypto');
  const make = () => {
    const { publicKey, privateKey } = gen('ed25519');
    const pubBytes = new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32));
    const privBytes = new Uint8Array(privateKey.export({ format: 'der', type: 'pkcs8' }).subarray(-32));
    return {
      pub: Buffer.from(pubBytes).toString('base64'),
      priv: Buffer.from(privBytes).toString('base64'),
      signMsg: async (m: Uint8Array) => Buffer.from(edSign(null, m, privateKey)).toString('base64'),
    };
  };
  return { server: make(), device: make() };
});

vi.mock('../../config/env', () => ({
  env: { ticketSigningPublicKey: server.pub },
}));
vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));
vi.mock('../bot-shield/bot-shield.service', () => ({
  BotShieldService: class {},
}));

import { VerifyService } from './verify.service';

async function buildQr(overrides: Partial<TicketCredential> = {}) {
  const cred: TicketCredential = {
    v: 1,
    ticketId: 't-1',
    showId: 's-1',
    showTitle: 'FairSeat Live',
    startsAt: '2027-02-01T18:00:00Z',
    seatLabel: 'C-8',
    holderName: 'Rohan Mehta',
    devicePublicKey: device.pub,
    issuedAt: 1,
    revision: 1,
    ...overrides,
  };
  const payload = await buildRotatingPayload(signCredential(cred, server.priv), device.signMsg);
  return encodeQr(payload);
}

describe('VerifyService', () => {
  const shield = { limit: vi.fn().mockResolvedValue(undefined) };

  it('verifies a genuine ticket and masks the holder name', async () => {
    const db = {
      ticket: { findUnique: vi.fn().mockResolvedValue({ id: 't-1', revision: 1, status: 'ACTIVE' }) },
      brandAbuseReport: { create: vi.fn() },
    };
    const svc = new VerifyService(db as never, shield as never);
    const res = await svc.verify(await buildQr(), '1.2.3.4');

    expect(res.valid).toBe(true);
    expect(res.ticket?.holderNameMasked).toBe('R•••• M••••');
    expect(res.ticket?.status).toBe('ACTIVE');
  });

  it('rejects already-used tickets and malformed QR payloads', async () => {
    const db = {
      ticket: { findUnique: vi.fn().mockResolvedValue({ id: 't-1', revision: 1, status: 'USED' }) },
      brandAbuseReport: { create: vi.fn() },
    };
    const svc = new VerifyService(db as never, shield as never);

    expect(await svc.verify('invalid', '1.2.3.4')).toMatchObject({ valid: false, reason: 'MALFORMED' });
    expect(await svc.verify(await buildQr(), '1.2.3.4')).toMatchObject({ valid: false, reason: 'ALREADY_SCANNED' });
  });

  it('records fan brand-abuse reports', async () => {
    const db = {
      ticket: { findUnique: vi.fn() },
      brandAbuseReport: { create: vi.fn().mockResolvedValue({ id: 'r1' }) },
    };
    const svc = new VerifyService(db as never, shield as never);

    await expect(svc.reportFakeSite('https://fake-tickets.example', 'scalping clone')).resolves.toEqual({ received: true });
    expect(db.brandAbuseReport.create).toHaveBeenCalledWith({
      data: { url: 'https://fake-tickets.example', note: 'scalping clone', source: 'FAN_REPORT' },
    });
  });
});
