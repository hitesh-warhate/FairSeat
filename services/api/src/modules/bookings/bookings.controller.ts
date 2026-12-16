import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CreateBooking } from '@fairseat/contracts';
import { AuthGuard, type AuthUser, CurrentUser } from '../../common/auth';
import { validate } from '../../common/validate';
import { BookingsService } from './bookings.service';

@Controller('bookings')
@UseGuards(AuthGuard)
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const b = validate(CreateBooking, body);
    return this.bookings.create(user.id, b.holdId, b.idempotencyKey, b.attendeeNames);
  }

  @Get()
  mine(@CurrentUser() user: AuthUser) {
    return this.bookings.mine(user.id);
  }

  @Get(':bookingId')
  one(@CurrentUser() user: AuthUser, @Param('bookingId') id: string) {
    return this.bookings.view(id, user.id);
  }
}
