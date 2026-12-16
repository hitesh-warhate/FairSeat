import { Controller } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

/** HTTP routes for notifications. Request/response shapes come from @fairseat/contracts. */
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}
}
