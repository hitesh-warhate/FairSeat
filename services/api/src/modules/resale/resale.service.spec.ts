import { describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env', () => ({
  env: { resaleOfferMinutes: 10, paymentGraceSeconds: 30 },
}));
vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
  isUniqueViolation: () => false,
}));
vi.mock('../bookings/bookings.service', () => ({
  BookingsService: class {},
}));
vi.mock('../payments/payments.service', () => ({
  PaymentsService: class {},
}));
vi.mock('../pricing/pricing.service', () => ({
  PricingService: class {},
}));

import { ResaleService } from './resale.service';

describe('ResaleService', () => {
  const futureShow = { startsAt: new Date(Date.now() + 86_400_000) };

  it('lists an active ticket at exact face value with capped seller fee', async () => {
    const db = {
      ticket: {
        findUnique: vi.fn().mockResolvedValue({
          id: 't1',
          holderId: 'u1',
          showId: 's1',
          tierId: 'tier1',
          facePaise: 1000_00,
          status: 'ACTIVE',
          show: futureShow,
        }),
        update: vi.fn((args) => args),
      },
      resaleListing: {
        upsert: vi.fn((args) => args),
        findFirst: vi.fn().mockResolvedValue(null),
      },
      $transaction: vi.fn().mockResolvedValue([]),
    };

    const svc = new ResaleService(db as never, {} as never, {} as never, {} as never);
    const res = await svc.returnTicket('u1', 't1');

    expect(res).toEqual({
      listed: true,
      facePaise: 1000_00,
      sellerFeePaise: 50_00,
      youGetBackPaise: 950_00,
    });
  });

  it('blocks cancelling a return while a waitlist fan has an active offer', async () => {
    const db = {
      resaleListing: {
        findUnique: vi.fn().mockResolvedValue({ id: 'l1', sellerId: 'u1', status: 'OFFERED' }),
      },
    };
    const svc = new ResaleService(db as never, {} as never, {} as never, {} as never);
    await expect(svc.cancelReturn('u1', 't1')).rejects.toMatchObject({ code: 'OFFER_IN_PROGRESS' });
  });

  it('rejects accepting an expired waitlist offer', async () => {
    const db = {
      resaleListing: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'l1',
          status: 'OFFERED',
          offeredToId: 'u2',
          offerExpiresAt: new Date(Date.now() - 1000),
        }),
      },
    };
    const svc = new ResaleService(db as never, {} as never, {} as never, {} as never);
    await expect(svc.acceptOffer('u2', 'l1', '550e8400-e29b-41d4-a716-446655440000', 'Meera')).rejects.toMatchObject({
      code: 'OFFER_EXPIRED',
    });
  });
});
