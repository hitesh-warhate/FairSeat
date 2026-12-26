import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { MockProvider } from './mock.provider';
import { RazorpayProvider } from './razorpay.provider';

describe('Payment providers', () => {
  it('MockProvider generates unique mock order and refund IDs', async () => {
    const mock = new MockProvider();
    const o1 = await mock.createOrder();
    const o2 = await mock.createOrder();
    const r = await mock.refund();

    expect(o1.orderId).toMatch(/^mock_order_[0-9a-f]{16}$/);
    expect(o1.orderId).not.toBe(o2.orderId);
    expect(r.refundId).toMatch(/^mock_rfnd_[0-9a-f]{16}$/);
  });

  it('RazorpayProvider verifies webhook HMAC signatures in constant time', () => {
    const provider = new RazorpayProvider({
      keyId: 'rzp_id',
      keySecret: 'rzp_secret',
      webhookSecret: 'whsec_test_123',
    });
    const rawBody = JSON.stringify({ event: 'payment.captured', amount: 50000 });
    const validSig = createHmac('sha256', 'whsec_test_123').update(rawBody).digest('hex');

    expect(provider.verifyWebhook(rawBody, validSig)).toBe(true);
    expect(provider.verifyWebhook(rawBody, 'deadbeef')).toBe(false);
    expect(provider.verifyWebhook(rawBody, undefined)).toBe(false);
  });
});
