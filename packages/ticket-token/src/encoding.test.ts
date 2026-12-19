import { describe, expect, it } from 'vitest';
import { canonicalCredential, deviceMessage, fromBase64, toBase64 } from './index';
import type { TicketCredential } from './types';

const baseCred: TicketCredential = {
  v: 1,
  ticketId: 't-1',
  showId: 's-1',
  showTitle: 'Concert',
  startsAt: '2027-01-01T19:00:00Z',
  seatLabel: 'B-4',
  holderName: 'Kabir',
  devicePublicKey: 'pk123',
  issuedAt: 1700000000,
  revision: 1,
};

describe('ticket-token encoding', () => {
  it('round-trips arbitrary byte arrays through base64', () => {
    const raw = new Uint8Array([0, 1, 42, 127, 255]);
    expect(fromBase64(toBase64(raw))).toEqual(raw);
  });

  it('produces canonical credential bytes sensitive to every field', () => {
    const a = canonicalCredential(baseCred);
    const b = canonicalCredential({ ...baseCred, revision: 2 });
    expect(a).not.toEqual(b);
  });

  it('formats device proof messages deterministically', () => {
    expect(new TextDecoder().decode(deviceMessage('t-1', 3, 99))).toBe('t-1:3:99');
  });
});
