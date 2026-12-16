import { Controller } from '@nestjs/common';
import { GroupBookingService } from './group-booking.service';

/** HTTP routes for group-booking. Request/response shapes come from @fairseat/contracts. */
@Controller('group-booking')
export class GroupBookingController {
  constructor(private readonly service: GroupBookingService) {}
}
