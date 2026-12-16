/**
 * Sessions, guards and the @CurrentUser() decorator.
 * A session is an opaque random token stored in Redis → { userId, verifiedAt }.
 */
import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { randomBytes } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { PrismaService } from '../infra/prisma.service';
import { RedisService } from '../infra/redis.service';
import { Errors } from './errors';

export interface Session {
  userId: string;
  /** When the phone OTP was last verified — used for sensitive actions like moving tickets. */
  verifiedAt: number;
}

export interface AuthUser {
  id: string;
  phone: string;
  name: string | null;
  role: 'FAN' | 'ADMIN';
  session: Session;
  token: string;
}

type Req = FastifyRequest & { user?: AuthUser };

const SESSION_TTL = 30 * 24 * 3600;
const sessionKey = (t: string) => `sess:${t}`;

@Injectable()
export class SessionStore {
  constructor(
    private readonly redis: RedisService,
    private readonly db: PrismaService,
  ) {}

  async create(userId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.redis.setJson(sessionKey(token), { userId, verifiedAt: Date.now() } satisfies Session, SESSION_TTL);
    return token;
  }

  async destroy(token: string) {
    await this.redis.del(sessionKey(token));
  }

  /** Resolve the bearer token on a request into a user, or null. */
  async resolve(req: Req): Promise<AuthUser | null> {
    if (req.user) return req.user;
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return null;
    const token = header.slice(7);
    const session = await this.redis.getJson<Session>(sessionKey(token));
    if (!session) return null;
    const u = await this.db.user.findUnique({ where: { id: session.userId } });
    if (!u) return null;
    req.user = { id: u.id, phone: u.phone, name: u.name, role: u.role, session, token };
    return req.user;
  }
}

const ROLE_KEY = 'fs:role';
/** Restrict a route to admins. */
export const AdminOnly = () => SetMetadata(ROLE_KEY, 'ADMIN');

/** Requires a signed-in, OTP-verified account. Add @AdminOnly() for admin routes. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionStore,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const user = await this.sessions.resolve(ctx.switchToHttp().getRequest<Req>());
    if (!user) throw Errors.unauthorized();
    const role = this.reflector.getAllAndOverride<string | undefined>(ROLE_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (role === 'ADMIN' && user.role !== 'ADMIN') throw Errors.forbidden();
    return true;
  }
}

/** Attaches the user when a valid token is present, but never blocks (e.g. public seat maps). */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly sessions: SessionStore) {}
  async canActivate(ctx: ExecutionContext) {
    await this.sessions.resolve(ctx.switchToHttp().getRequest<Req>());
    return true;
  }
}

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Req>().user);

/** The browser's device public key, sent by the fan website on every request. */
export const DeviceKey = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => (ctx.switchToHttp().getRequest<Req>().headers['x-device-key'] as string | undefined) ?? null,
);

export const ClientIp = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Req>().ip);
