import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AdminOnly, AuthGuard } from '../../common/auth';
import { CatalogSyncService } from './catalog-sync.service';

@Controller('admin/catalog')
@UseGuards(AuthGuard)
@AdminOnly()
export class CatalogSyncController {
  constructor(private readonly sync: CatalogSyncService) {}

  @Get()
  async overview() {
    return { status: await this.sync.status(), movies: await this.sync.movies() };
  }

  @Post('sync')
  run() {
    return this.sync.run();
  }
}
