import { describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env', () => ({
  env: { seatHoldTtlSeconds: 480, queueTokenSecret: 'test-secret', admissionTokenMinutes: 20 },
}));
vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));
vi.mock('../../infra/redis.service', () => ({
  RedisService: class {},
}));
vi.mock('../bot-shield/bot-shield.service', () => ({
  BotShieldService: class {},
}));
vi.mock('../pricing/pricing.service', () => ({
  PricingService: class {},
}));

import { SeatLocksService } from './seat-locks.service';

describe('SeatLocksService', () => {
  const shield = { limit: vi.fn().mockResolvedValue(undefined), bumpRisk: vi.fn().mockResolvedValue(undefined) };

  it('enforces tier publication, sale open time, and waiting room admission before holding seats', async () => {
    const db = {
      show: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ id: 's1', tiers: [], onSaleAt: new Date(Date.now() + 60_000), usesWaitingRoom: false })
          .mockResolvedValueOnce({ id: 's1', tiers: [], onSaleAt: new Date(Date.now() + 60_000), usesWaitingRoom: false })
          .mockResolvedValueOnce({ id: 's1', tiers: [], onSaleAt: new Date(Date.now() - 60_000), usesWaitingRoom: true }),
      },
    };
    const pricing = {
      tiersPublishedInTime: vi.fn().mockReturnValueOnce(false).mockReturnValue(true),
    };
    const svc = new SeatLocksService(db as never, {} as never, pricing as never, shield as never);

    await expect(svc.hold('u1', 's1', ['seat1'])).rejects.toMatchObject({ code: 'TIERS_NOT_PUBLISHED' });
    await expect(svc.hold('u1', 's1', ['seat1'])).rejects.toMatchObject({ code: 'SALE_NOT_OPEN' });
    await expect(svc.hold('u1', 's1', ['seat1'], 'bad-token')).rejects.toMatchObject({ code: 'NEEDS_ADMISSION' });
  });

  it('rejects expired holds and prevents releasing another user’s hold', async () => {
    const redis = {
      getJson: vi
        .fn()
        .mockResolvedValueOnce({ holdId: 'h1', userId: 'u1', expiresAt: Date.now() - 1000 })
        .mockResolvedValueOnce({ holdId: 'h1', userId: 'other-user', expiresAt: Date.now() + 60_000 }),
    };
    const svc = new SeatLocksService({} as never, redis as never, {} as never, shield as never);

    await expect(svc.getForUser('u1', 'h1')).rejects.toMatchObject({ code: 'HOLD_EXPIRED' });
    await expect(svc.releaseOwned('u1', 'h1')).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
