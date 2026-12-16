import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { TransferTicket } from '@fairseat/contracts';
import { AuthGuard, type AuthUser, CurrentUser } from '../../common/auth';
import { validate } from '../../common/validate';
import { TransfersService } from './transfers.service';

@Controller('tickets')
@UseGuards(AuthGuard)
export class TransfersController {
  constructor(private readonly transfers: TransfersService) {}

  @Post(':ticketId/transfer')
  transfer(@CurrentUser() user: AuthUser, @Param('ticketId') id: string, @Body() body: unknown) {
    const b = validate(TransferTicket, body);
    return this.transfers.transfer(user.id, id, b.recipientPhone, b.recipientName);
  }
}
