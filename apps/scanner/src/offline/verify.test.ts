import { generateKeyPairSync, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildRotatingPayload, encodeQr, signCredential, toBase64, type TicketCredential } from '@fairseat/ticket-token';
import type { ScanRecord, SyncData } from './store';
import { checkAtGate } from './verify';

function generateEd25519Pair() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pubRaw = new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32));
  const privRaw = new Uint8Array(privateKey.export({ format: 'der', type: 'pkcs8' }).subarray(-32));
  return {
    pubB64: toBase64(pubRaw),
    privB64: toBase64(privRaw),
    signMessage: async (m: Uint8Array) => toBase64(new Uint8Array(sign(null, m, privateKey))),
  };
}

const server = generateEd25519Pair();
const device = generateEd25519Pair();

const sync: SyncData = {
  show: { id: 'show-1', eventTitle: 'Indie Live', startsAt: '2027-01-01T18:00:00Z' },
  serverPublicKey: server.pubB64,
  revisions: { t1: 1, t2: 2 },
  used: ['t-used'],
  syncedAt: '2027-01-01T17:00:00Z',
};

function makeCredential(overrides: Partial<TicketCredential> = {}): TicketCredential {
  return {
    v: 1,
    ticketId: 't1',
    showId: 'show-1',
    showTitle: 'Indie Live',
    startsAt: '2027-01-01T18:00:00Z',
    seatLabel: 'A-12',
    holderName: 'Riya Sharma',
    devicePublicKey: device.pubB64,
    issuedAt: 1,
    revision: 1,
    ...overrides,
  };
}

async function makeQr(overrides: Partial<TicketCredential> = {}) {
  const signed = signCredential(makeCredential(overrides), server.privB64);
  const payload = await buildRotatingPayload(signed, device.signMessage);
  return encodeQr(payload);
}

describe('offline gate verification', () => {
  it('admits a valid rotating QR ticket and trims whitespace', async () => {
    const code = await makeQr();
    const res = checkAtGate(`  ${code}  `, sync, []);
    expect(res).toMatchObject({ ok: true, reason: null, ticketId: 't1', holderName: 'Riya Sharma', seatLabel: 'A-12' });
  });

  it('rejects malformed QR strings', () => {
    expect(checkAtGate('bad-qr', sync, [])).toMatchObject({ ok: false, reason: 'MALFORMED', ticketId: null });
  });

  it('blocks re-entry from synced used list or local OK scans, while ignoring prior rejected attempts', async () => {
    const usedQr = await makeQr({ ticketId: 't-used' });
    expect(checkAtGate(usedQr, sync, [])).toMatchObject({ ok: false, reason: 'ALREADY_SCANNED', ticketId: 't-used' });

    const okScan: ScanRecord = {
      showId: 'show-1',
      ticketId: 't1',
      result: 'OK',
      scannedAt: '2027-01-01T17:30:00Z',
      gate: 'G1',
      uploaded: 0,
    };
    const rejectedScan: ScanRecord = { ...okScan, result: 'REJECTED:EXPIRED_WINDOW' };
    const qr = await makeQr();

    expect(checkAtGate(qr, sync, [rejectedScan]).ok).toBe(true);
    expect(checkAtGate(qr, sync, [okScan])).toMatchObject({ ok: false, reason: 'ALREADY_SCANNED' });
  });

  it('rejects transferred/revoked ticket revisions and wrong-show tickets', async () => {
    const oldRevQr = await makeQr({ ticketId: 't2', revision: 1 });
    expect(checkAtGate(oldRevQr, sync, [])).toMatchObject({ ok: false, reason: 'REVOKED' });

    const wrongShowQr = await makeQr({ showId: 'show-other' });
    expect(checkAtGate(wrongShowQr, sync, [])).toMatchObject({ ok: false, reason: 'WRONG_SHOW' });
  });
});
