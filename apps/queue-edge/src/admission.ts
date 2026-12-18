/**
 * Token-bucket admission: N fans per second per show; issues signed admission tokens (P0).
 * Uses WebCrypto HMAC-SHA256 in the exact `<base64url payload>.<base64url sig>` format verified by services/api.
 */

export interface EdgeAdmissionClaims {
  sub: string;
  showId: string;
  exp: number;
}

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(str.length / 4) * 4, '=');
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

/** Total fans admitted from the start of on-sale up to `nowMs`. */
export function admittedCountAt(onSaleMs: number, nowMs: number, admitPerSecond: number): number {
  if (admitPerSecond <= 0) throw new Error('admitPerSecond must be positive');
  if (nowMs < onSaleMs) return 0;
  return Math.floor(((nowMs - onSaleMs) / 1000) * admitPerSecond);
}

/** Sign an admission token bound to user + show using HMAC-SHA256. */
export async function signAdmissionToken(
  sub: string,
  showId: string,
  secret: string,
  ttlMinutes = 15,
  nowMs = Date.now(),
): Promise<string> {
  const claims: EdgeAdmissionClaims = { sub, showId, exp: nowMs + ttlMinutes * 60_000 };
  const payload = toBase64Url(encoder.encode(JSON.stringify(claims)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(sig))}`;
}

/** Verify an edge-issued admission token against user, show, secret, and current time. */
export async function verifyEdgeAdmissionToken(
  token: string | undefined,
  sub: string,
  showId: string,
  secret: string,
  nowMs = Date.now(),
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  const [payload, sig] = parts;
  try {
    const validSig = await crypto.subtle.verify('HMAC', await hmacKey(secret), fromBase64Url(sig), encoder.encode(payload));
    if (!validSig) return false;
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as EdgeAdmissionClaims;
    return claims.sub === sub && claims.showId === showId && claims.exp > nowMs;
  } catch {
    return false;
  }
}
