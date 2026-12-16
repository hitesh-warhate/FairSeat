/**
 * CatalogSyncModule · P0 (live catalogue)
 * Pulls movies now playing in India from TMDB and schedules FairSeat showtimes for them,
 * priced from the cinema's published rate card. Runs every 6 h from the worker; admins can
 * also trigger it from the admin console.
 */
import { Module } from '@nestjs/common';
import { CatalogSyncController } from './catalog-sync.controller';
import { CatalogSyncService } from './catalog-sync.service';

@Module({ controllers: [CatalogSyncController], providers: [CatalogSyncService], exports: [CatalogSyncService] })
export class CatalogSyncModule {}
