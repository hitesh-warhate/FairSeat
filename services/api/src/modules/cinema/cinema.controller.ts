import { Controller } from '@nestjs/common';
import { CinemaService } from './cinema.service';

/** HTTP routes for cinema. Request/response shapes come from @fairseat/contracts. */
@Controller('cinema')
export class CinemaController {
  constructor(private readonly service: CinemaService) {}
}
