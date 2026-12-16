import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { HoldView } from '@fairseat/contracts';
import { env } from '../../config/env';
import { Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { RedisService } from '../../infra/redis.service';
import { BotShieldService } from '../bot-shield/bot-shield.service';
import { PricingService } from '../pricing/pricing.service';
import { verifyAdmissionToken } from '../queue/admission-token';
import { HOLD_SEATS_LUA, holdKey, RELEASE_SEATS_LUA, seatKey, userHoldKey } from './seat-lock.lua';

export interface StoredHold {
  holdId: string;
  userId: string;
  showId: string;
  expiresAt: number;
  seats: Array<{ id: string; label: string; tierId: string; tierName: string; basePaise: number }>;
}

/**
 * Seat holds (P0). A picked seat is locked in Redis with SET NX + TTL (8 minutes by default).
 * Abandoned checkouts free their seats automatically when the TTL expires — no cleanup job needed.
 * A hold never becomes a sale by itself: payment confirmation writes SeatSale rows in Postgres,
 * whose primary key (showId, seatId) makes a double booking impossible even if Redis misbehaved.
 */
@Injectable()
export class SeatLocksService {
  constructor(
    private readonly db: PrismaService,
    private readonly redis: RedisService,
    private readonly pricing: PricingService,
    private readonly shield: BotShieldService,
  ) {}

  async hold(userId: string, showId: string, seatIds: string[], admissionToken?: string): Promise<HoldView> {
    await this.shield.limit(`hold:${userId}`, 30, 60, userId);
    const show = await this.db.show.findUnique({ where: { id: showId }, include: { tiers: true } });
    if (!show) throw Errors.notFound('Show');

    // Compliance + fairness gates
    if (!this.pricing.tiersPublishedInTime(show)) throw Errors.tiersNotPublished();
    if (Date.now() < show.onSaleAt.getTime()) throw Errors.saleNotOpen();
    if (show.usesWaitingRoom && !verifyAdmissionToken(admissionToken, userId, showId)) throw Errors.needsAdmission();

    const unique = [...new Set(seatIds)];
    const seats = await this.db.seat.findMany({ where: { id: { in: unique }, layoutId: show.layoutId } });
    if (seats.length !== unique.length) throw Errors.notFound('Seat');

    // One ID = N tickets: owned tickets + this hold must fit the per-person limit.
    const owned = await this.db.ticket.count({ where: { showId, holderId: userId, status: { in: ['ACTIVE', 'LISTED', 'USED'] } } });
    if (owned + unique.length > show.maxPerUser) {
      if (owned + unique.length > show.maxPerUser + 2) await this.shield.bumpRisk(userId, 3, 'over ticket limit');
      throw Errors.limitExceeded(show.maxPerUser);
    }

    const sold = await this.db.seatSale.count({ where: { showId, seatId: { in: unique } } });
    if (sold > 0) throw Errors.seatUnavailable();

    const seatTier = (section: string) => show.tiers.find((t) => t.sections.includes(section));
    const stored: StoredHold = {
      holdId: randomUUID(),
      userId,
      showId,
      expiresAt: Date.now() + env.seatHoldTtlSeconds * 1000,
      seats: seats.map((s) => {
        const t = seatTier(s.section);
        if (!t) throw Errors.seatUnavailable();
        return { id: s.id, label: s.label, tierId: t.id, tierName: t.name, basePaise: t.basePaise };
      }),
    };

    // A fan has one hold per show: picking again replaces the previous hold.
    await this.releaseForUser(userId, showId);

    const ok = await this.redis.eval(HOLD_SEATS_LUA, unique.length, ...unique.map((id) => seatKey(showId, id)), stored.holdId, env.seatHoldTtlSeconds);
    if (ok !== 1) throw Errors.seatUnavailable();

    await this.redis.setJson(holdKey(stored.holdId), stored, env.seatHoldTtlSeconds + 60);
    await this.redis.set(userHoldKey(userId, showId), stored.holdId, 'EX', env.seatHoldTtlSeconds);
    return this.view(stored);
  }

  async get(holdId: string): Promise<StoredHold | null> {
    const h = await this.redis.getJson<StoredHold>(holdKey(holdId));
    return h && h.expiresAt > Date.now() ? h : null;
  }

  async getForUser(userId: string, holdId: string): Promise<HoldView> {
    const h = await this.get(holdId);
    if (!h || h.userId !== userId) throw Errors.holdExpired();
    return this.view(h);
  }

  async currentHold(userId: string, showId: string): Promise<StoredHold | null> {
    const id = await this.redis.get(userHoldKey(userId, showId));
    return id ? this.get(id) : null;
  }

  async release(holdId: string) {
    const h = await this.redis.getJson<StoredHold>(holdKey(holdId));
    if (!h) return;
    await this.redis.eval(RELEASE_SEATS_LUA, h.seats.length, ...h.seats.map((s) => seatKey(h.showId, s.id)), holdId);
    await this.redis.del(holdKey(holdId));
    if ((await this.redis.get(userHoldKey(h.userId, h.showId))) === holdId) await this.redis.del(userHoldKey(h.userId, h.showId));
  }

  async releaseForUser(userId: string, showId: string) {
    const id = await this.redis.get(userHoldKey(userId, showId));
    if (id) await this.release(id);
  }

  async releaseOwned(userId: string, holdId: string) {
    const h = await this.redis.getJson<StoredHold>(holdKey(holdId));
    if (h && h.userId !== userId) throw Errors.forbidden();
    await this.release(holdId);
    return { released: true };
  }

  /** seatId → holdId for every currently held seat in a show (for the seat map). */
  async heldSeats(showId: string, seatIds: string[]): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    for (let i = 0; i < seatIds.length; i += 500) {
      const chunk = seatIds.slice(i, i + 500);
      const vals = await this.redis.mget(...chunk.map((id) => seatKey(showId, id)));
      vals.forEach((v, j) => v && out.set(chunk[j]!, v));
    }
    return out;
  }

  view(h: StoredHold): HoldView {
    const lines = h.seats.map((s) => ({ ...s, price: this.pricing.price(s.basePaise) }));
    const sum = (k: 'basePaise' | 'ticketTaxPaise' | 'feePaise' | 'feeTaxPaise' | 'allInPaise') => lines.reduce((t, l) => t + l.price[k], 0);
    return {
      holdId: h.holdId,
      showId: h.showId,
      expiresAt: new Date(h.expiresAt).toISOString(),
      seats: lines.map((l) => ({ id: l.id, label: l.label, tierName: l.tierName, allInPaise: l.price.allInPaise })),
      totalAllInPaise: sum('allInPaise'),
      breakdown: { basePaise: sum('basePaise'), ticketTaxPaise: sum('ticketTaxPaise'), feePaise: sum('feePaise'), feeTaxPaise: sum('feeTaxPaise') },
    };
  }
}
