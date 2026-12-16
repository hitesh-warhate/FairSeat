import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env';
import { Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { RedisService } from '../../infra/redis.service';

/**
 * Bot shield (P0). Layers, cheapest first:
 *  1. Cloudflare Turnstile at sign-in and queue entry (enabled when TURNSTILE_SECRET_KEY is set).
 *  2. Verified phone (OTP) per account — enforced by AuthGuard on every booking-path route.
 *  3. Rate limits per phone / IP / user in Redis.
 *  4. Risk score: rate-limit hits raise it; high-risk accounts are shown in the admin fraud queue.
 *  5. One ID = N tickets, enforced at hold time AND again at payment.
 */
@Injectable()
export class BotShieldService {
  private readonly log = new Logger(BotShieldService.name);

  constructor(
    private readonly redis: RedisService,
    private readonly db: PrismaService,
  ) {}

  async verifyTurnstile(token: string | undefined, ip: string): Promise<void> {
    if (!env.turnstileSecret) return; // local dev: no Turnstile configured
    if (!token) throw Errors.rateLimited();
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.turnstileSecret, response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success: boolean };
    if (!data.success) throw Errors.rateLimited();
  }

  /** Fixed-window rate limit. Throws RATE_LIMITED and bumps the user's risk score when exceeded. */
  async limit(key: string, max: number, windowSeconds: number, userId?: string): Promise<void> {
    const k = `rl:${key}:${Math.floor(Date.now() / 1000 / windowSeconds)}`;
    const n = await this.redis.incr(k);
    if (n === 1) await this.redis.expire(k, windowSeconds);
    if (n > max) {
      if (userId) await this.bumpRisk(userId, 5, `rate limit ${key}`);
      throw Errors.rateLimited();
    }
  }

  async bumpRisk(userId: string, by: number, reason: string) {
    this.log.warn(`risk +${by} for ${userId}: ${reason}`);
    await this.db.user.update({ where: { id: userId }, data: { riskScore: { increment: by } } });
  }
}
