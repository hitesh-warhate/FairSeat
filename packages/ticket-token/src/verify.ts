import { ed25519 } from '@noble/curves/ed25519';
import { canonicalCredential, deviceMessage, fromBase64 } from './encoding';
import { currentWindow } from './rotate';
import type { RotatingQrPayload, SignedCredential, VerifyResult } from './types';

export interface GateContext {
  /** Show being scanned at this gate. Omit to accept any show (public verify page). */
  showId?: string;
  serverPublicKeyB64: string;
  /** ticketId -> current valid revision (synced before doors). Missing = accept the credential's revision. */
  currentRevision?: Map<string, number> | Record<string, number>;
  nowMs?: number;
  /** Allowed clock skew in windows (default 1). */
  skewWindows?: number;
  /** Skip the rotating-proof check (public verify page only checks the credential). */
  credentialOnly?: boolean;
}

function safeVerify(sigB64: string, msg: Uint8Array, pubB64: string): boolean {
  try {
    return ed25519.verify(fromBase64(sigB64), msg, fromBase64(pubB64));
  } catch {
    return false;
  }
}

export function verifyCredential(signed: SignedCredential, serverPublicKeyB64: string): boolean {
  return safeVerify(signed.serverSignature, canonicalCredential(signed.credential), serverPublicKeyB64);
}

/** Gate scanner: fully offline verification of a rotating QR payload. */
export function verifyAtGate(payload: RotatingQrPayload, ctx: GateContext): VerifyResult {
  const c = payload.signed.credential;

  // 1) Issued by FairSeat?
  if (!verifyCredential(payload.signed, ctx.serverPublicKeyB64)) return { ok: false, reason: 'BAD_SERVER_SIG' };

  // 2) Right show?
  if (ctx.showId && c.showId !== ctx.showId) return { ok: false, reason: 'WRONG_SHOW', credential: c };

  // 3) Still the current owner's copy?
  const revs = ctx.currentRevision;
  const current = revs instanceof Map ? revs.get(c.ticketId) : revs?.[c.ticketId];
  if (current !== undefined && c.revision !== current) return { ok: false, reason: 'REVOKED', credential: c };

  if (ctx.credentialOnly) return { ok: true, credential: c };

  // 4) Fresh window? (screenshots go stale within 20 s)
  const skew = ctx.skewWindows ?? 1;
  const now = currentWindow(ctx.nowMs ?? Date.now());
  if (Math.abs(now - payload.window) > skew) return { ok: false, reason: 'EXPIRED_WINDOW', credential: c };

  // 5) Signed by the bound device?
  const msg = deviceMessage(c.ticketId, c.revision, payload.window);
  if (!safeVerify(payload.deviceSignature, msg, c.devicePublicKey)) {
    return { ok: false, reason: 'BAD_DEVICE_SIG', credential: c };
  }
  return { ok: true, credential: c };
}
