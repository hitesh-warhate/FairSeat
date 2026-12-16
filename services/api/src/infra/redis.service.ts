import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { env } from '../config/env';

/** Redis client: waiting-room positions (sorted sets), seat locks (SET NX + TTL), sessions, rate limits. */
@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor() {
    super(env.redisUrl, { maxRetriesPerRequest: 3 });
  }

  async getJson<T>(key: string): Promise<T | null> {
    const v = await this.get(key);
    return v ? (JSON.parse(v) as T) : null;
  }

  async setJson(key: string, value: unknown, ttlSeconds: number) {
    await this.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  }

  async onModuleDestroy() {
    this.disconnect();
  }
}
