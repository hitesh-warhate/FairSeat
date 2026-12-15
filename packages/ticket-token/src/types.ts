/** Server-signed ticket credential. Embedded in the QR together with the rotating proof. */
export interface TicketCredential {
  v: 1;
  ticketId: string;
  showId: string;
  showTitle: string;
  startsAt: string; // ISO
  seatLabel: string | null; // null for general admission
  holderName: string;
  devicePublicKey: string; // base64 Ed25519 key of the bound browser
  issuedAt: number; // unix seconds
  revision: number; // increments on transfer / resale; older revisions are revoked
}

export interface SignedCredential {
  credential: TicketCredential;
  serverSignature: string; // base64
}

/** What the QR encodes at any given moment. */
export interface RotatingQrPayload {
  signed: SignedCredential;
  window: number; // floor(now / rotationSeconds)
  deviceSignature: string; // device key signs `${ticketId}:${revision}:${window}`
}

export type VerifyFailure =
  | 'MALFORMED'
  | 'BAD_SERVER_SIG'
  | 'BAD_DEVICE_SIG'
  | 'EXPIRED_WINDOW'
  | 'REVOKED'
  | 'WRONG_SHOW'
  | 'ALREADY_SCANNED';

export type VerifyResult =
  | { ok: true; credential: TicketCredential }
  | { ok: false; reason: VerifyFailure; credential?: TicketCredential };

export const VERIFY_MESSAGES: Record<VerifyFailure, string> = {
  MALFORMED: 'Not a FairSeat ticket code',
  BAD_SERVER_SIG: 'Forged ticket — not issued by FairSeat',
  BAD_DEVICE_SIG: 'Ticket is not being shown from the bound device',
  EXPIRED_WINDOW: 'Old code — likely a screenshot. Ask the fan to open the live ticket',
  REVOKED: 'Ticket was transferred or resold — this copy is no longer valid',
  WRONG_SHOW: 'Ticket is for a different show',
  ALREADY_SCANNED: 'Ticket already used for entry',
};
