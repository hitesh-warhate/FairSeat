import { describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env', () => ({
  env: { razorpay: null },
}));
vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));

import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  it('creates a mock payment order and persists a CREATED payment row', async () => {
    const db = {
      payment: { create: vi.fn().mockResolvedValue({}) },
    };
    const svc = new PaymentsService(db as never);
    const intent = await svc.createOrder('booking-1', 590_00);

    expect(intent.provider).toBe('mock');
    expect(intent.amountPaise).toBe(590_00);
    expect(intent.orderId).toMatch(/^mock_order_/);
    expect(db.payment.create).toHaveBeenCalledWith({
      data: {
        bookingId: 'booking-1',
        provider: 'mock',
        providerOrderId: intent.orderId,
        amountPaise: 590_00,
        status: 'CREATED',
      },
    });
  });

  it('caps refunds to remaining refundable balance and sets REFUNDED only on full refund', async () => {
    const db = {
      payment: {
        findUniqueOrThrow: vi
          .fn()
          .mockResolvedValueOnce({ id: 'p1', providerOrderId: 'ord_1', providerPaymentId: 'pay_1', amountPaise: 500_00, refundedPaise: 0 })
          .mockResolvedValueOnce({ id: 'p1', providerOrderId: 'ord_1', providerPaymentId: 'pay_1', amountPaise: 500_00, refundedPaise: 200_00 })
          .mockResolvedValueOnce({ id: 'p2', providerOrderId: 'ord_2', providerPaymentId: null, amountPaise: 500_00, refundedPaise: 0 }),
        update: vi.fn().mockResolvedValue({}),
      },
    };
    const svc = new PaymentsService(db as never);

    await svc.refund('p1', 200_00, 'partial');
    expect(db.payment.update).toHaveBeenLastCalledWith({
      where: { id: 'p1' },
      data: { refundedPaise: 200_00, refundReason: 'partial', status: 'CAPTURED' },
    });

    await svc.refund('p1', 999_00, 'full');
    expect(db.payment.update).toHaveBeenLastCalledWith({
      where: { id: 'p1' },
      data: { refundedPaise: 500_00, refundReason: 'full', status: 'REFUNDED' },
    });

    await svc.refund('p2', 100_00, 'no provider payment');
    expect(db.payment.update).toHaveBeenCalledTimes(2);
  });
});
