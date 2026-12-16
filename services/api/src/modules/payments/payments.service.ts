import { Injectable, Logger } from '@nestjs/common';
import type { PaymentIntentView } from '@fairseat/contracts';
import { env } from '../../config/env';
import { PrismaService } from '../../infra/prisma.service';
import { MockProvider } from './providers/mock.provider';
import type { PaymentProvider } from './providers/payment-provider';
import { RazorpayProvider } from './providers/razorpay.provider';

/**
 * Payment orders and refunds (P0). Every money movement is recorded on the Payment row,
 * so admin can reconcile and nothing is ever lost.
 */
@Injectable()
export class PaymentsService {
  private readonly log = new Logger(PaymentsService.name);
  readonly provider: PaymentProvider = env.razorpay ? new RazorpayProvider(env.razorpay) : new MockProvider();

  constructor(private readonly db: PrismaService) {
    this.log.log(`Payment provider: ${this.provider.name}`);
  }

  get razorpay(): RazorpayProvider | null {
    return this.provider instanceof RazorpayProvider ? this.provider : null;
  }

  async createOrder(bookingId: string, amountPaise: number): Promise<PaymentIntentView> {
    const { orderId } = await this.provider.createOrder({ receipt: bookingId, amountPaise });
    await this.db.payment.create({
      data: { bookingId, provider: this.provider.name, providerOrderId: orderId, amountPaise, status: 'CREATED' },
    });
    return { provider: this.provider.name, orderId, amountPaise, razorpayKeyId: env.razorpay?.keyId };
  }

  intentFor(p: { provider: string; providerOrderId: string; amountPaise: number }): PaymentIntentView {
    return { provider: p.provider as 'mock' | 'razorpay', orderId: p.providerOrderId, amountPaise: p.amountPaise, razorpayKeyId: env.razorpay?.keyId };
  }

  /** Refund (part of) a captured payment and record it. Safe to call for already-refunded amounts. */
  async refund(paymentId: string, amountPaise: number, reason: string) {
    const p = await this.db.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const refundable = p.amountPaise - p.refundedPaise;
    const amount = Math.min(amountPaise, refundable);
    if (amount <= 0 || !p.providerPaymentId) return;
    await this.provider.refund({ paymentId: p.providerPaymentId, amountPaise: amount, reason });
    const refundedPaise = p.refundedPaise + amount;
    await this.db.payment.update({
      where: { id: p.id },
      data: { refundedPaise, refundReason: reason, status: refundedPaise >= p.amountPaise ? 'REFUNDED' : 'CAPTURED' },
    });
    this.log.log(`Refunded ₹${amount / 100} on ${p.providerOrderId} (${reason})`);
  }
}
