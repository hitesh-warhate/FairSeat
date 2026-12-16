/**
 * FnbModule · P1
 * Food & beverage menus per screen, pre-orders, pickup code on the ticket.
 */
import { Module } from '@nestjs/common';
import { FnbController } from './fnb.controller';
import { FnbService } from './fnb.service';

@Module({
  controllers: [FnbController],
  providers: [FnbService],
  exports: [FnbService],
})
export class FnbModule {}
