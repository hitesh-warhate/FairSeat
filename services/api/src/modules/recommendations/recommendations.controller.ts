import { Controller } from '@nestjs/common';
import { RecommendationsService } from './recommendations.service';

/** HTTP routes for recommendations. Request/response shapes come from @fairseat/contracts. */
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly service: RecommendationsService) {}
}
