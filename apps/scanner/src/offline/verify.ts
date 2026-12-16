/**
 * Offline gate check: verifyAtGate() from @fairseat/ticket-token, plus re-entry blocking using the
 * synced "used" list and this phone's own scans. No network needed.
 */
import { decodeQr, VERIFY_MESSAGES, verifyAtGate, type VerifyFailure } from '@fairseat/ticket-token';
import type { ScanRecord, SyncData } from './store';

export interface GateResult {
  ok: boolean;
  reason: VerifyFailure | null;
  message: string;
  ticketId: string | null;
  holderName?: string;
  seatLabel?: string | null;
}

export function checkAtGate(code: string, sync: SyncData, localScans: ScanRecord[]): GateResult {
  const payload = decodeQr(code.trim());
  if (!payload) return { ok: false, reason: 'MALFORMED', message: VERIFY_MESSAGES.MALFORMED, ticketId: null };
  const c = payload.signed.credential;
  const r = verifyAtGate(payload, { showId: sync.show.id, serverPublicKeyB64: sync.serverPublicKey, currentRevision: sync.revisions });
  const base = { ticketId: c.ticketId, holderName: c.holderName, seatLabel: c.seatLabel };
  if (!r.ok) return { ok: false, reason: r.reason, message: VERIFY_MESSAGES[r.reason], ...base };

  const alreadyUsed = sync.used.includes(c.ticketId) || localScans.some((s) => s.ticketId === c.ticketId && s.result === 'OK');
  if (alreadyUsed) return { ok: false, reason: 'ALREADY_SCANNED', message: VERIFY_MESSAGES.ALREADY_SCANNED, ...base };

  return { ok: true, reason: null, message: 'Valid ticket — let them in', ...base };
}
