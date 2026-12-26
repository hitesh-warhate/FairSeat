import { describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env', () => ({
  env: { paymentGraceSeconds: 30 },
}));
vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
  isUniqueViolation: () => false,
}));
vi.mock('../seat-locks/seat-locks.service', () => ({
  SeatLocksService: class {},
}));
vi.mock('../payments/payments.service', () => ({
  PaymentsService: class {},
}));
vi.mock('../pricing/pricing.service', () => ({
  PricingService: class {},
}));

import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  it('enforces idempotency ownership and validates attendee count against held seats', async () => {
    const db = {
      booking: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ id: 'b1', userId: 'other-user' })
          .mockResolvedValueOnce(null),
      },
    };
    const locks = {
      get: vi.fn().mockResolvedValue({
        holdId: 'h1',
        userId: 'u1',
        showId: 's1',
        expiresAt: Date.now() + 60_000,
        seats: [
          { id: 'seat1', label: 'A1', tierId: 't1', tierName: 'Gold', basePaise: 500_00 },
          { id: 'seat2', label: 'A2', tierId: 't1', tierName: 'Gold', basePaise: 500_00 },
        ],
      }),
    };

    const svc = new BookingsService(db as never, locks as never, {} as never, {} as never);

    await expect(svc.create('u1', 'h1', '550e8400-e29b-41d4-a716-446655440000', ['Asha'])).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(svc.create('u1', 'h1', '550e8400-e29b-41d4-a716-446655440001', ['Only One'])).rejects.toMatchObject({
      code: 'VALIDATION',
    });
  });

  it('expires stale PENDING_PAYMENT bookings after payment grace window', async () => {
    const db = {
      booking: { updateMany: vi.fn().mockResolvedValue({ count: 3 }) },
    };
    const svc = new BookingsService(db as never, {} as never, {} as never, {} as never);
    await expect(svc.expirePending()).resolves.toEqual({ expired: 3 });
  });
});
