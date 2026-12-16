/**
 * ShowsModule · P0
 * Show pages and live seat maps (sold / held / your hold / accessible seats).
 */
import { Module } from '@nestjs/common';
import { SeatLocksModule } from '../seat-locks/seat-locks.module';
import { ShowsController } from './shows.controller';
import { ShowsService } from './shows.service';

@Module({ imports: [SeatLocksModule], controllers: [ShowsController], providers: [ShowsService] })
export class ShowsModule {}
