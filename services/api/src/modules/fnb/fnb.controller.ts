import { Controller } from '@nestjs/common';
import { FnbService } from './fnb.service';

/** HTTP routes for fnb. Request/response shapes come from @fairseat/contracts. */
@Controller('fnb')
export class FnbController {
  constructor(private readonly service: FnbService) {}
}
