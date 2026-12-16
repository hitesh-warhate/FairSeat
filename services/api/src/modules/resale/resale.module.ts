/**
 * ResaleModule · P0
 * Face-value returns + waiting list. Seller's copy is revoked, buyer gets a re-signed ticket.
 * Capped seller fee. No resale above face value — ever (ADR 0004).
 */
import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { PaymentsModule } from '../payments/payments.module';
import { ResaleController } from './resale.controller';
import { ResaleService } from './resale.service';

@Module({ imports: [BookingsModule, PaymentsModule], controllers: [ResaleController], providers: [ResaleService], exports: [ResaleService] })
export class ResaleModule {}
