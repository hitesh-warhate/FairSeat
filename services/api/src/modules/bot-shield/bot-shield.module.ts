/**
 * BotShieldModule · P0
 * Turnstile, verified phone OTP, rate limits and risk scoring. Used by auth, queue and seat-locks.
 */
import { Global, Module } from '@nestjs/common';
import { BotShieldService } from './bot-shield.service';

@Global()
@Module({ providers: [BotShieldService], exports: [BotShieldService] })
export class BotShieldModule {}
