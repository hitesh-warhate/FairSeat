/**
 * PresaleModule · P1
 * Verified-fan pre-registration, OTP + device check, lottery draw, time-boxed access codes.
 */
import { Module } from '@nestjs/common';
import { PresaleController } from './presale.controller';
import { PresaleService } from './presale.service';

@Module({
  controllers: [PresaleController],
  providers: [PresaleService],
  exports: [PresaleService],
})
export class PresaleModule {}
