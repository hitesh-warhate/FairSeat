/**
 * OrganizerModule · P1 (minimal version ships with P0)
 * Self-serve event builder, show + tier setup (24 h publication rule), live sales, waiting-list size.
 */
import { Module } from '@nestjs/common';
import { QueueModule } from '../queue/queue.module';
import { OrganizerAccessService } from './organizer-access.service';
import { OrganizerController } from './organizer.controller';
import { OrganizerService } from './organizer.service';

@Module({
  imports: [QueueModule],
  controllers: [OrganizerController],
  providers: [OrganizerService, OrganizerAccessService],
  exports: [OrganizerAccessService],
})
export class OrganizerModule {}
