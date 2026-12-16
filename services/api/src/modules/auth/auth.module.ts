/**
 * AuthModule · P0
 * Phone OTP sign-in, sessions, device registration (binds the browser key used for tickets).
 */
import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({ controllers: [AuthController], providers: [AuthService], exports: [AuthService] })
export class AuthModule {}
