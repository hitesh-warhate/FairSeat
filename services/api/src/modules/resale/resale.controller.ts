import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JoinWaitlist } from '@fairseat/contracts';
import { z } from 'zod';
import { AuthGuard, type AuthUser, CurrentUser } from '../../common/auth';
import { validate } from '../../common/validate';
import { ResaleService } from './resale.service';

@Controller()
@UseGuards(AuthGuard)
export class ResaleController {
  constructor(private readonly resale: ResaleService) {}

  /** Return a ticket to the face-value waiting list. */
  @Post('tickets/:ticketId/return')
  returnTicket(@CurrentUser() user: AuthUser, @Param('ticketId') id: string) {
    return this.resale.returnTicket(user.id, id);
  }

  @Delete('tickets/:ticketId/return')
  cancelReturn(@CurrentUser() user: AuthUser, @Param('ticketId') id: string) {
    return this.resale.cancelReturn(user.id, id);
  }

  @Get('waitlist')
  mine(@CurrentUser() user: AuthUser) {
    return this.resale.mine(user.id);
  }

  @Post('waitlist')
  join(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const b = validate(JoinWaitlist, body);
    return this.resale.join(user.id, b.showId, b.tierId);
  }

  @Delete('waitlist/:entryId')
  leave(@CurrentUser() user: AuthUser, @Param('entryId') id: string) {
    return this.resale.leave(user.id, id);
  }

  @Post('resale/:listingId/accept')
  accept(@CurrentUser() user: AuthUser, @Param('listingId') id: string, @Body() body: unknown) {
    const b = validate(z.object({ idempotencyKey: z.string().uuid(), attendeeName: z.string().trim().min(2).max(60) }), body);
    return this.resale.acceptOffer(user.id, id, b.idempotencyKey, b.attendeeName);
  }
}
