import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, type AuthUser, CurrentUser, DeviceKey } from '../../common/auth';
import { TicketsService } from './tickets.service';

@Controller('tickets')
@UseGuards(AuthGuard)
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get()
  mine(@CurrentUser() user: AuthUser, @DeviceKey() deviceKey: string | null) {
    return this.tickets.mine(user.id, deviceKey);
  }

  @Get(':ticketId')
  one(@CurrentUser() user: AuthUser, @Param('ticketId') id: string, @DeviceKey() deviceKey: string | null) {
    return this.tickets.one(user.id, id, deviceKey);
  }

  @Post(':ticketId/bind')
  bind(@CurrentUser() user: AuthUser, @Param('ticketId') id: string, @DeviceKey() deviceKey: string | null) {
    return this.tickets.bind(user.id, id, deviceKey, user.session);
  }
}
