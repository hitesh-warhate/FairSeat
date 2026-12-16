/**
 * JobsModule · P0
 * Internal endpoints the worker calls on a schedule: expire bookings, expire resale offers,
 * reconcile payments.
 */
import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { CatalogSyncModule } from '../catalog-sync/catalog-sync.module';
import { ResaleModule } from '../resale/resale.module';
import { JobsController } from './jobs.controller';

@Module({ imports: [BookingsModule, ResaleModule, CatalogSyncModule], controllers: [JobsController] })
export class JobsModule {}
