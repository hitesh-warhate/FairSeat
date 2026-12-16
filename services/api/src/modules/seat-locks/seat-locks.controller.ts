import { Body, Controller, Delete, Get, Headers, Param, Post, UseGuards } from '@nestjs/common';
import { HoldSeats } from '@fairseat/contracts';
import { AuthGuard, type AuthUser, CurrentUser } from '../../common/auth';
import { validate } from '../../common/validate';
import { SeatLocksService } from './seat-locks.service';

@Controller('holds')
@UseGuards(AuthGuard)
export class SeatLocksController {
  constructor(private readonly locks: SeatLocksService) {}

  /** Hold seats for 8 minutes. Waiting-room shows require the X-Admission-Token header. */
  @Post()
  hold(@CurrentUser() user: AuthUser, @Body() body: unknown, @Headers('x-admission-token') admission?: string) {
    const b = validate(HoldSeats, body);
    return this.locks.hold(user.id, b.showId, b.seatIds, admission);
  }

  @Get(':holdId')
  get(@CurrentUser() user: AuthUser, @Param('holdId') holdId: string) {
    return this.locks.getForUser(user.id, holdId);
  }

  @Delete(':holdId')
  release(@CurrentUser() user: AuthUser, @Param('holdId') holdId: string) {
    return this.locks.releaseOwned(user.id, holdId);
  }
}
