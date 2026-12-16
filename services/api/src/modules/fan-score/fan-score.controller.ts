import { Controller } from '@nestjs/common';
import { FanScoreService } from './fan-score.service';

/** HTTP routes for fan-score. Request/response shapes come from @fairseat/contracts. */
@Controller('fan-score')
export class FanScoreController {
  constructor(private readonly service: FanScoreService) {}
}
