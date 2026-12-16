import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CreateEvent, CreateShow } from '@fairseat/contracts';
import { z } from 'zod';
import { AuthGuard, type AuthUser, CurrentUser } from '../../common/auth';
import { validate } from '../../common/validate';
import { OrganizerService } from './organizer.service';

@Controller('organizer')
@UseGuards(AuthGuard)
export class OrganizerController {
  constructor(private readonly org: OrganizerService) {}

  @Get('overview')
  overview(@CurrentUser() u: AuthUser) {
    return this.org.overview(u.id);
  }

  @Get('events')
  events(@CurrentUser() u: AuthUser) {
    return this.org.events(u.id);
  }

  @Post('events')
  createEvent(@CurrentUser() u: AuthUser, @Body() body: unknown) {
    return this.org.createEvent(u.id, validate(CreateEvent, body));
  }

  @Get('events/:eventId')
  event(@CurrentUser() u: AuthUser, @Param('eventId') id: string) {
    return this.org.event(u.id, id);
  }

  @Post('events/:eventId/shows')
  createShow(@CurrentUser() u: AuthUser, @Param('eventId') id: string, @Body() body: unknown) {
    return this.org.createShow(u.id, id, validate(CreateShow, body));
  }

  @Get('venues')
  venues() {
    return this.org.venues();
  }

  @Get('shows/:showId/live')
  live(@CurrentUser() u: AuthUser, @Param('showId') id: string) {
    return this.org.live(u.id, id);
  }

  @Post('shows/:showId/demo/restart-onsale')
  restart(@CurrentUser() u: AuthUser, @Param('showId') id: string, @Body() body: unknown) {
    return this.org.restartOnSale(u.id, id, validate(z.object({ minutes: z.number().min(0.5).max(120) }), body).minutes);
  }

  @Post('shows/:showId/demo/simulate-crowd')
  crowd(@CurrentUser() u: AuthUser, @Param('showId') id: string, @Body() body: unknown) {
    return this.org.simulateCrowd(u.id, id, validate(z.object({ count: z.number().int().min(1).max(100_000) }), body).count);
  }
}
