import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ScanUpload } from '@fairseat/contracts';
import { AuthGuard, type AuthUser, CurrentUser } from '../../common/auth';
import { validate } from '../../common/validate';
import { ScannerSyncService } from './scanner-sync.service';

@Controller('scanner')
@UseGuards(AuthGuard)
export class ScannerSyncController {
  constructor(private readonly sync: ScannerSyncService) {}

  @Get('shows')
  shows(@CurrentUser() u: AuthUser) {
    return this.sync.shows(u.id);
  }

  @Get('shows/:showId/sync')
  download(@CurrentUser() u: AuthUser, @Param('showId') id: string) {
    return this.sync.sync(u.id, id);
  }

  @Post('shows/:showId/scans')
  upload(@CurrentUser() u: AuthUser, @Param('showId') id: string, @Body() body: unknown) {
    return this.sync.upload(u.id, id, validate(ScanUpload, body).scans);
  }
}
