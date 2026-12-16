/**
 * QueueModule · P0
 * Fair virtual waiting room: random positions (Redis sorted set), admit N fans/sec/show,
 * signed admission tokens. In production the status endpoint is fronted by apps/queue-edge.
 */
import { Module } from '@nestjs/common';
import { QueueController } from './queue.controller';
import { QueueService } from './queue.service';

@Module({ controllers: [QueueController], providers: [QueueService], exports: [QueueService] })
export class QueueModule {}
