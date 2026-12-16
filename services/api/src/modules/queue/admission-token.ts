import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env';

/**
 * Signed admission token handed to a fan when the queue admits them.
 * Short-lived and bound to user + show. Checked on every seat-hold request for waiting-room shows.
 * Stateless, so the edge (Cloudflare Worker) can issue the same token in production.
 */
export interface AdmissionClaims {
  sub: string; // user id
  showId: string;
  exp: number; // unix ms
}

const sign = (payload: string) => createHmac('sha256', env.queueTokenSecret).update(payload).digest('base64url');

export function issueAdmissionToken(sub: string, showId: string): string {
  const claims: AdmissionClaims = { sub, showId, exp: Date.now() + env.admissionTokenMinutes * 60_000 };
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyAdmissionToken(token: string | undefined, sub: string, showId: string): boolean {
  if (!token) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  try {
    const c = JSON.parse(Buffer.from(payload, 'base64url').toString()) as AdmissionClaims;
    return c.sub === sub && c.showId === showId && c.exp > Date.now();
  } catch {
    return false;
  }
}
