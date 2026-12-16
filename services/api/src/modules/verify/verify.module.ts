/**
 * VerifyModule · P0
 * Public "verify a ticket" endpoint used by fans and venues to spot fakes, plus fake-site reports.
 */
import { Module } from '@nestjs/common';
import { VerifyController } from './verify.controller';
import { VerifyService } from './verify.service';

@Module({ controllers: [VerifyController], providers: [VerifyService] })
export class VerifyModule {}
