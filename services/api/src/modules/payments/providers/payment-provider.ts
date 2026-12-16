/** A payment gateway. Razorpay in production; MockProvider for local development and tests. */
export interface PaymentProvider {
  readonly name: 'mock' | 'razorpay';
  createOrder(input: { receipt: string; amountPaise: number }): Promise<{ orderId: string }>;
  refund(input: { paymentId: string; amountPaise: number; reason: string }): Promise<{ refundId: string }>;
}
