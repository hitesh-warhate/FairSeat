import { describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env', () => ({
  env: { turnstileSecret: null },
}));
vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));
vi.mock('../../infra/redis.service', () => ({
  RedisService: class {},
}));

import { BotShieldService } from './bot-shield.service';

describe('BotShieldService', () => {
  it('sets TTL on first window hit and allows requests within limit', async () => {
    const redis = {
      incr: vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2),
      expire: vi.fn().mockResolvedValue(1),
    };
    const db = { user: { update: vi.fn() } };
    const shield = new BotShieldService(redis as never, db as never);

    await shield.limit('otp:9876543210', 3, 60);
    await shield.limit('otp:9876543210', 3, 60);

    expect(redis.expire).toHaveBeenCalledTimes(1);
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it('throws RATE_LIMITED and increments user risk score when limit is exceeded', async () => {
    const redis = {
      incr: vi.fn().mockResolvedValue(4),
      expire: vi.fn(),
    };
    const db = { user: { update: vi.fn().mockResolvedValue({}) } };
    const shield = new BotShieldService(redis as never, db as never);

    await expect(shield.limit('hold:u1', 3, 60, 'u1')).rejects.toThrow();
    expect(db.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { riskScore: { increment: 5 } },
    });
  });

  it('skips Turnstile network call when secret is unset in local dev', async () => {
    const shield = new BotShieldService({} as never, {} as never);
    await expect(shield.verifyTurnstile(undefined, '127.0.0.1')).resolves.toBeUndefined();
  });
});
