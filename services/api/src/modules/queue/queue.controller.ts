import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JoinQueue } from '@fairseat/contracts';
import { AuthGuard, type AuthUser, ClientIp, CurrentUser } from '../../common/auth';
import { validate } from '../../common/validate';
import { QueueService } from './queue.service';

@Controller('queue')
@UseGuards(AuthGuard)
export class QueueController {
  constructor(private readonly queue: QueueService) {}

  @Post(':showId/join')
  join(@Param('showId') showId: string, @CurrentUser() user: AuthUser, @Body() body: unknown, @ClientIp() ip: string) {
    return this.queue.join(showId, user.id, validate(JoinQueue, body).turnstileToken, ip);
  }

  @Get(':showId/status')
  status(@Param('showId') showId: string, @CurrentUser() user: AuthUser) {
    return this.queue.status(showId, user.id);
  }
}
