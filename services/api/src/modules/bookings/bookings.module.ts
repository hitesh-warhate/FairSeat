/**
 * BookingsModule · P0
 * Idempotent bookings from a live hold; payment confirmation → SeatSale + tickets in one
 * transaction; automatic refunds when a hold expired or a seat was already sold.
 */
import { Module } from '@nestjs/common';
import { PaymentsModule } from '../payments/payments.module';
import { SeatLocksModule } from '../seat-locks/seat-locks.module';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { FulfilmentService } from './fulfilment.service';
import { PaymentCallbacksController } from './payment-callbacks.controller';

@Module({
  imports: [PaymentsModule, SeatLocksModule],
  controllers: [BookingsController, PaymentCallbacksController],
  providers: [BookingsService, FulfilmentService],
  exports: [BookingsService, FulfilmentService],
})
export class BookingsModule {}
