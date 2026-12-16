import { Controller, Get } from '@nestjs/common';
import { PricingService } from './pricing.service';

@Controller()
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  /** Public: the published fee rate, shown on the /fees page. */
  @Get('fees')
  fees() {
    return this.pricing.fees();
  }
}
