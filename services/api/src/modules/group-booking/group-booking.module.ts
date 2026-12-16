/**
 * GroupBookingModule · P1
 * Group cart, per-member UPI collect via Razorpay, 10-minute hold, release unpaid seats.
 */
import { Module } from '@nestjs/common';
import { GroupBookingController } from './group-booking.controller';
import { GroupBookingService } from './group-booking.service';

@Module({
  controllers: [GroupBookingController],
  providers: [GroupBookingService],
  exports: [GroupBookingService],
})
export class GroupBookingModule {}
