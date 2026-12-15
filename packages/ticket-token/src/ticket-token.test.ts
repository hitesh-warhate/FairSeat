import { describe, expect, it } from 'vitest';
import { ed25519 } from '@noble/curves/ed25519';
import { buildRotatingPayload, decodeQr, encodeQr, signCredential, toBase64, verifyAtGate } from './index';
import type { TicketCredential } from './types';

const server = ed25519.utils.randomPrivateKey();
const device = ed25519.utils.randomPrivateKey();
const serverPub = toBase64(ed25519.getPublicKey(server));

const cred: TicketCredential = {
  v: 1, ticketId: 't1', showId: 's1', showTitle: 'Show', startsAt: '2027-01-01T00:00:00Z',
  seatLabel: 'A-1', holderName: 'Asha', devicePublicKey: toBase64(ed25519.getPublicKey(device)),
  issuedAt: 0, revision: 1,
};
const signDevice = async (m: Uint8Array) => toBase64(ed25519.sign(m, device));

describe('ticket-token', () => {
  it('accepts a live ticket and round-trips through the QR string', async () => {
    const now = Date.now();
    const p = await buildRotatingPayload(signCredential(cred, toBase64(server)), signDevice, now);
    const decoded = decodeQr(encodeQr(p))!;
    expect(verifyAtGate(decoded, { serverPublicKeyB64: serverPub, showId: 's1', nowMs: now }).ok).toBe(true);
  });

  it('rejects a screenshot after the window passes', async () => {
    const now = Date.now();
    const p = await buildRotatingPayload(signCredential(cred, toBase64(server)), signDevice, now);
    const r = verifyAtGate(p, { serverPublicKeyB64: serverPub, nowMs: now + 120_000 });
    expect(r).toMatchObject({ ok: false, reason: 'EXPIRED_WINDOW' });
  });

  it('rejects an old revision after transfer', async () => {
    const p = await buildRotatingPayload(signCredential(cred, toBase64(server)), signDevice);
    const r = verifyAtGate(p, { serverPublicKeyB64: serverPub, currentRevision: { t1: 2 } });
    expect(r).toMatchObject({ ok: false, reason: 'REVOKED' });
  });

  it('rejects a forged credential', async () => {
    const forged = signCredential({ ...cred, holderName: 'Scalper' }, toBase64(ed25519.utils.randomPrivateKey()));
    const p = await buildRotatingPayload(forged, signDevice);
    expect(verifyAtGate(p, { serverPublicKeyB64: serverPub })).toMatchObject({ ok: false, reason: 'BAD_SERVER_SIG' });
  });
});
