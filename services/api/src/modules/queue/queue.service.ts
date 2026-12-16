import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import type { QueueStatusView } from '@fairseat/contracts';
import { Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { RedisService } from '../../infra/redis.service';
import { BotShieldService } from '../bot-shield/bot-shield.service';
import { issueAdmissionToken } from './admission-token';
import { EARLY_SPAN, lateScore, queueKeys } from './queue.keys';

/**
 * Fair virtual waiting room (P0).
 *
 *  - Everyone who joins BEFORE the on-sale time gets a RANDOM place. Arriving early, refreshing,
 *    or running 1,000 bots buys no advantage. Joining twice keeps your original place (ZADD NX).
 *  - People who join AFTER the sale opens queue behind them in arrival order.
 *  - Admission is a token bucket: `admitPerSecond` fans per second per show, computed from time
 *    since opening — no shared counter to contend on, and it can be computed at the edge.
 *  - Admitted fans get a signed admission token (see admission-token.ts) required to hold seats.
 */
@Injectable()
export class QueueService {
  constructor(
    private readonly db: PrismaService,
    private readonly redis: RedisService,
    private readonly shield: BotShieldService,
  ) {}

  private async show(showId: string) {
    const s = await this.db.show.findUnique({ where: { id: showId } });
    if (!s) throw Errors.notFound('Show');
    return s;
  }

  private admittedCount(onSaleAt: Date, perSecond: number, now = Date.now()) {
    if (now < onSaleAt.getTime()) return 0;
    return Math.floor(((now - onSaleAt.getTime()) / 1000) * perSecond) + perSecond;
  }

  async join(showId: string, userId: string, turnstileToken: string | undefined, ip: string): Promise<QueueStatusView> {
    const show = await this.show(showId);
    await this.shield.verifyTurnstile(turnstileToken, ip);
    await this.shield.limit(`queue:${userId}`, 20, 60, userId);
    if (show.usesWaitingRoom) {
      const now = Date.now();
      const score = now < show.onSaleAt.getTime() ? randomInt(0, EARLY_SPAN) : lateScore(now - show.onSaleAt.getTime());
      await this.redis.zadd(queueKeys.positions(showId), 'NX', score, userId);
    }
    return this.status(showId, userId);
  }

  async status(showId: string, userId: string): Promise<QueueStatusView> {
    const show = await this.show(showId);
    const base = { onSaleAt: show.onSaleAt.toISOString(), admitPerSecond: show.admitPerSecond };
    if (!show.usesWaitingRoom) {
      return { ...base, state: 'NOT_REQUIRED', position: null, aheadOfYou: null, totalInQueue: 0, estimatedWaitSeconds: 0, admissionToken: null };
    }
    const key = queueKeys.positions(showId);
    const [rank, total] = await Promise.all([this.redis.zrank(key, userId), this.redis.zcard(key)]);
    if (rank === null) {
      return { ...base, state: 'IN_QUEUE', position: null, aheadOfYou: null, totalInQueue: total, estimatedWaitSeconds: null, admissionToken: null };
    }
    const now = Date.now();
    const position = rank + 1;
    if (now < show.onSaleAt.getTime()) {
      // Before opening, positions are still being drawn — show the count, not a place.
      return { ...base, state: 'WAITING_FOR_START', position: null, aheadOfYou: null, totalInQueue: total, estimatedWaitSeconds: null, admissionToken: null };
    }
    const admitted = this.admittedCount(show.onSaleAt, show.admitPerSecond, now);
    if (rank < admitted) {
      return { ...base, state: 'ADMITTED', position, aheadOfYou: 0, totalInQueue: total, estimatedWaitSeconds: 0, admissionToken: issueAdmissionToken(userId, showId) };
    }
    const ahead = rank - admitted + 1;
    return {
      ...base,
      state: 'IN_QUEUE',
      position,
      aheadOfYou: ahead,
      totalInQueue: total,
      estimatedWaitSeconds: Math.ceil(ahead / show.admitPerSecond),
      admissionToken: null,
    };
  }

  async length(showId: string) {
    return this.redis.zcard(queueKeys.positions(showId));
  }

  /** Demo / load-test helper: add N simulated fans to the queue (they never buy). */
  async simulateCrowd(showId: string, count: number) {
    const show = await this.show(showId);
    const now = Date.now();
    const args: Array<string | number> = [];
    for (let i = 0; i < count; i++) {
      const score = now < show.onSaleAt.getTime() ? randomInt(0, EARLY_SPAN) : lateScore(now - show.onSaleAt.getTime()) + i;
      args.push(score, `sim:${now}:${i}`);
    }
    for (let i = 0; i < args.length; i += 2000) await this.redis.zadd(queueKeys.positions(showId), ...args.slice(i, i + 2000));
    return { added: count, total: await this.length(showId) };
  }

  async reset(showId: string) {
    await this.redis.del(queueKeys.positions(showId));
  }
}
