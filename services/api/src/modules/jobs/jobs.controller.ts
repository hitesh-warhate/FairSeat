import { Controller, Headers, Param, Post } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env';
import { Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { BookingsService } from '../bookings/bookings.service';
import { CatalogSyncService } from '../catalog-sync/catalog-sync.service';
import { ResaleService } from '../resale/resale.service';

/**
 * Internal job endpoints. services/worker SCHEDULES jobs (BullMQ repeatables) and calls these;
 * the business logic stays in one place, inside the API modules that own the data.
 * Protected by a shared secret header — never exposed through the public gateway.
 */
@Controller('internal/jobs')
export class JobsController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly resale: ResaleService,
    private readonly db: PrismaService,
    private readonly catalogSync: CatalogSyncService,
  ) {}

  @Post(':name')
  async run(@Param('name') name: string, @Headers('x-internal-secret') secret?: string) {
    const a = Buffer.from(secret ?? '');
    const b = Buffer.from(env.internalJobSecret);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw Errors.forbidden();

    switch (name) {
      case 'expire-bookings':
        return this.bookings.expirePending();
      case 'expire-resale-offers':
        return this.resale.expireOffers();
      case 'payment-reconciliation': {
        // Orders never paid whose booking has expired → FAILED, so dashboards stay accurate.
        const r = await this.db.payment.updateMany({
          where: { status: 'CREATED', booking: { status: { in: ['EXPIRED', 'CANCELLED'] } } },
          data: { status: 'FAILED' },
        });
        return { failed: r.count };
      }
      case 'sync-movies': {
        const s = await this.catalogSync.run();
        return { imported: s.lastRun?.imported ?? 0, showsCreated: s.lastRun?.showsCreated ?? 0, configured: s.configured ? 1 : 0 };
      }
      default:
        throw Errors.notFound('Job');
    }
  }
}
