import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { type AuthUser, CurrentUser, OptionalAuthGuard } from '../../common/auth';
import { ShowsService } from './shows.service';

@Controller('shows')
export class ShowsController {
  constructor(private readonly shows: ShowsService) {}

  /** Public seat map; when signed in, your own held seats are marked MINE. */
  @Get(':showId/seats')
  @UseGuards(OptionalAuthGuard)
  seatMap(@Param('showId') showId: string, @CurrentUser() user?: AuthUser) {
    return this.shows.seatMap(showId, user?.id ?? null);
  }
}
