/**
 * ScannerSyncModule · P0
 * Distributes the server public key + ticket revisions to gate scanners; ingests offline scans.
 */
import { Module } from '@nestjs/common';
import { OrganizerModule } from '../organizer/organizer.module';
import { ScannerSyncController } from './scanner-sync.controller';
import { ScannerSyncService } from './scanner-sync.service';

@Module({ imports: [OrganizerModule], controllers: [ScannerSyncController], providers: [ScannerSyncService] })
export class ScannerSyncModule {}
