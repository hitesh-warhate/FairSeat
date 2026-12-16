/**
 * PricingModule · P0
 * Wraps @fairseat/pricing. All-in tier prices, availability, the 24-hour tier publication rule
 * and the public fee-rate endpoint. No surge pricing.
 */
import { Global, Module } from '@nestjs/common';
import { PricingController } from './pricing.controller';
import { PricingService } from './pricing.service';

@Global()
@Module({ controllers: [PricingController], providers: [PricingService], exports: [PricingService] })
export class PricingModule {}
