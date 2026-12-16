import { Controller } from '@nestjs/common';
import { PresaleService } from './presale.service';

/** HTTP routes for presale. Request/response shapes come from @fairseat/contracts. */
@Controller('presale')
export class PresaleController {
  constructor(private readonly service: PresaleService) {}
}
