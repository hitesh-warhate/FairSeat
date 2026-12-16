import { Injectable, Logger } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import type { Me, SessionView } from '@fairseat/contracts';
import { env } from '../../config/env';
import { SessionStore } from '../../common/auth';
import { DomainError } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { RedisService } from '../../infra/redis.service';
import { BotShieldService } from '../bot-shield/bot-shield.service';

const OTP_TTL = 300;
const otpKey = (phone: string) => `otp:${phone}`;

/** Phone OTP sign-in. In development the code is returned to the client instead of sent by SMS. */
@Injectable()
export class AuthService {
  private readonly log = new Logger(AuthService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly redis: RedisService,
    private readonly sessions: SessionStore,
    private readonly shield: BotShieldService,
  ) {}

  async requestOtp(phone: string, turnstileToken: string | undefined, ip: string) {
    await this.shield.verifyTurnstile(turnstileToken, ip);
    await this.shield.limit(`otp:phone:${phone}`, 5, 600);
    await this.shield.limit(`otp:ip:${ip}`, 30, 600);

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.redis.setJson(otpKey(phone), { code, attempts: 0 }, OTP_TTL);
    // Production: send via SMS / WhatsApp provider here.
    this.log.log(`OTP for ${phone.slice(0, 2)}******${phone.slice(-2)} issued`);
    const exists = !!(await this.db.user.findUnique({ where: { phone }, select: { id: true } }));
    return { sent: true, isNewUser: !exists, devCode: env.isProduction ? undefined : code };
  }

  async verifyOtp(phone: string, code: string, name?: string): Promise<SessionView> {
    const stored = await this.redis.getJson<{ code: string; attempts: number }>(otpKey(phone));
    if (!stored) throw new DomainError('OTP_EXPIRED', 'Code expired. Request a new one', 400);
    if (stored.attempts >= 5) throw new DomainError('OTP_LOCKED', 'Too many wrong attempts. Request a new code', 429);
    if (stored.code !== code) {
      await this.redis.setJson(otpKey(phone), { ...stored, attempts: stored.attempts + 1 }, OTP_TTL);
      throw new DomainError('OTP_WRONG', 'That code is not right', 400);
    }
    await this.redis.del(otpKey(phone));

    const user = await this.db.user.upsert({
      where: { phone },
      update: name ? { name } : {},
      create: { phone, name: name ?? null },
    });
    const token = await this.sessions.create(user.id);
    return { token, user: await this.me(user.id) };
  }

  async me(userId: string): Promise<Me> {
    const u = await this.db.user.findUniqueOrThrow({
      where: { id: userId },
      include: { organizers: { include: { organizer: true } } },
    });
    return {
      id: u.id,
      phone: u.phone,
      name: u.name,
      role: u.role,
      organizers: u.organizers.map((m) => ({ id: m.organizerId, name: m.organizer.name, role: m.role })),
    };
  }

  /** Register this browser's Ed25519 public key so tickets can be bound to it. */
  async registerDevice(userId: string, publicKey: string, userAgent?: string) {
    const existing = await this.db.device.findUnique({ where: { publicKey } });
    if (existing && existing.userId !== userId) throw new DomainError('DEVICE_IN_USE', 'This device key belongs to another account', 409);
    if (!existing) await this.db.device.create({ data: { userId, publicKey, userAgent: userAgent?.slice(0, 200) } });
    return { registered: true };
  }

  async updateName(userId: string, name: string) {
    await this.db.user.update({ where: { id: userId }, data: { name } });
    return this.me(userId);
  }
}
