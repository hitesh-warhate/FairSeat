/**
 * PaymentsModule · P0
 * Razorpay orders and refunds (mock gateway in development). Webhooks and payment
 * confirmation live in bookings/payment-callbacks.controller.ts, next to the booking logic they drive.
 */
import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';

@Module({ providers: [PaymentsService], exports: [PaymentsService] })
export class PaymentsModule {}
