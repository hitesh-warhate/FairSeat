import { Body, Controller, Get, Headers, Patch, Post, UseGuards } from '@nestjs/common';
import { RegisterDevice, RequestOtp, VerifyOtp } from '@fairseat/contracts';
import { z } from 'zod';
import { AuthGuard, type AuthUser, ClientIp, CurrentUser, SessionStore } from '../../common/auth';
import { validate } from '../../common/validate';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionStore,
  ) {}

  @Post('otp/request')
  requestOtp(@Body() body: unknown, @ClientIp() ip: string) {
    const b = validate(RequestOtp, body);
    return this.auth.requestOtp(b.phone, b.turnstileToken, ip);
  }

  @Post('otp/verify')
  verifyOtp(@Body() body: unknown) {
    const b = validate(VerifyOtp, body);
    return this.auth.verifyOtp(b.phone, b.code, b.name);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @Patch('me')
  @UseGuards(AuthGuard)
  updateMe(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const b = validate(z.object({ name: z.string().trim().min(2).max(60) }), body);
    return this.auth.updateName(user.id, b.name);
  }

  @Post('devices')
  @UseGuards(AuthGuard)
  registerDevice(@CurrentUser() user: AuthUser, @Body() body: unknown, @Headers('user-agent') ua?: string) {
    return this.auth.registerDevice(user.id, validate(RegisterDevice, body).publicKey, ua);
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  async logout(@CurrentUser() user: AuthUser) {
    await this.sessions.destroy(user.token);
    return { ok: true };
  }
}
