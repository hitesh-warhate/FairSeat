import type { RotatingQrPayload, TicketCredential } from './types';

export const QR_PREFIX = 'FS1.';

const enc = new TextEncoder();
const dec = new TextDecoder();

export const utf8 = (s: string) => enc.encode(s);

export function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const toB64Url = (s: string) => toBase64(utf8(s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64Url = (s: string) => {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return dec.decode(fromBase64(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
};

/** Canonical, order-fixed encoding of a credential — the exact bytes the server signs. */
export function canonicalCredential(c: TicketCredential): Uint8Array {
  return utf8(
    JSON.stringify([
      c.v, c.ticketId, c.showId, c.showTitle, c.startsAt, c.seatLabel,
      c.holderName, c.devicePublicKey, c.issuedAt, c.revision,
    ]),
  );
}

export const deviceMessage = (ticketId: string, revision: number, window: number) =>
  utf8(`${ticketId}:${revision}:${window}`);

/** Compact string placed in the QR code. */
export function encodeQr(p: RotatingQrPayload): string {
  return QR_PREFIX + toB64Url(JSON.stringify({ c: p.signed.credential, s: p.signed.serverSignature, w: p.window, d: p.deviceSignature }));
}

export function decodeQr(text: string): RotatingQrPayload | null {
  try {
    if (!text.startsWith(QR_PREFIX)) return null;
    const o = JSON.parse(fromB64Url(text.slice(QR_PREFIX.length)));
    if (!o?.c?.ticketId || typeof o.s !== 'string' || typeof o.w !== 'number' || typeof o.d !== 'string') return null;
    return { signed: { credential: o.c, serverSignature: o.s }, window: o.w, deviceSignature: o.d };
  } catch {
    return null;
  }
}
