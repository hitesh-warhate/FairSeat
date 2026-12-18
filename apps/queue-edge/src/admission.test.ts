import { describe, expect, it } from 'vitest';
import { admittedCountAt, signAdmissionToken, verifyEdgeAdmissionToken } from './admission';

describe('queue-edge admission', () => {
  it('releases 0 fans before on-sale and admits N fans/sec after on-sale', () => {
    const onSale = 1_700_000_000_000;
    expect(admittedCountAt(onSale, onSale - 1000, 500)).toBe(0);
    expect(admittedCountAt(onSale, onSale + 3000, 500)).toBe(1500);
  });

  it('signs and verifies tokens bound to user, show, and expiry', async () => {
    const now = 1_700_000_000_000;
    const secret = 'test-edge-secret';
    const token = await signAdmissionToken('user-1', 'show-1', secret, 10, now);

    expect(await verifyEdgeAdmissionToken(token, 'user-1', 'show-1', secret, now + 60_000)).toBe(true);
    expect(await verifyEdgeAdmissionToken(token, 'user-2', 'show-1', secret, now + 60_000)).toBe(false);
    expect(await verifyEdgeAdmissionToken(token, 'user-1', 'show-2', secret, now + 60_000)).toBe(false);
    expect(await verifyEdgeAdmissionToken(token, 'user-1', 'show-1', 'wrong-secret', now + 60_000)).toBe(false);
    expect(await verifyEdgeAdmissionToken(token, 'user-1', 'show-1', secret, now + 11 * 60_000)).toBe(false);
  });
});
