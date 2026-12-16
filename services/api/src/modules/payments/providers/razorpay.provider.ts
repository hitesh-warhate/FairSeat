import { createHmac, timingSafeEqual } from 'node:crypto';
import type { PaymentProvider } from './payment-provider';

/**
 * Razorpay Orders + Refunds over REST. Enabled when RAZORPAY_KEY_ID is set.
 * Webhooks are verified with verifyWebhook() before any booking is confirmed.
 */
export class RazorpayProvider implements PaymentProvider {
  readonly name = 'razorpay' as const;

  constructor(private readonly cfg: { keyId: string; keySecret: string; webhookSecret: string }) {}

  private async call<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`https://api.razorpay.com/v1${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${this.cfg.keyId}:${this.cfg.keySecret}`).toString('base64')}`,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Razorpay ${path} failed: ${res.status}`);
    return (await res.json()) as T;
  }

  async createOrder(input: { receipt: string; amountPaise: number }) {
    const o = await this.call<{ id: string }>('/orders', { amount: input.amountPaise, currency: 'INR', receipt: input.receipt });
    return { orderId: o.id };
  }

  async refund(input: { paymentId: string; amountPaise: number; reason: string }) {
    const r = await this.call<{ id: string }>(`/payments/${input.paymentId}/refund`, {
      amount: input.amountPaise,
      notes: { reason: input.reason },
    });
    return { refundId: r.id };
  }

  verifyWebhook(rawBody: string, signature: string | undefined): boolean {
    if (!signature) return false;
    const expected = Buffer.from(createHmac('sha256', this.cfg.webhookSecret).update(rawBody).digest('hex'));
    const given = Buffer.from(signature);
    return expected.length === given.length && timingSafeEqual(expected, given);
  }
}
