import { randomBytes } from 'node:crypto';
import type { PaymentProvider } from './payment-provider';

/**
 * Local-development gateway. Orders and refunds succeed instantly; the fan website shows a
 * simulated UPI screen that calls POST /payments/mock/:orderId/pay. No money moves.
 */
export class MockProvider implements PaymentProvider {
  readonly name = 'mock' as const;

  async createOrder() {
    return { orderId: `mock_order_${randomBytes(8).toString('hex')}` };
  }

  async refund() {
    return { refundId: `mock_rfnd_${randomBytes(8).toString('hex')}` };
  }
}
