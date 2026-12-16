import { Controller } from '@nestjs/common';
import { PayoutsService } from './payouts.service';

/** HTTP routes for payouts. Request/response shapes come from @fairseat/contracts. */
@Controller('payouts')
export class PayoutsController {
  constructor(private readonly service: PayoutsService) {}
}
