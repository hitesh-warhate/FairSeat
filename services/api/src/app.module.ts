/**
 * Root module. Every feature is a self-contained module under src/modules.
 * Modules talk to each other only through exported services.
 */
import { Module } from '@nestjs/common';
import { CommonModule } from './common/common.module';
import { InfraModule } from './infra/infra.module';
// ── P0 ──
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { BotShieldModule } from './modules/bot-shield/bot-shield.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { CatalogSyncModule } from './modules/catalog-sync/catalog-sync.module';
import { ComplianceModule } from './modules/compliance/compliance.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { QueueModule } from './modules/queue/queue.module';
import { ResaleModule } from './modules/resale/resale.module';
import { ScannerSyncModule } from './modules/scanner-sync/scanner-sync.module';
import { SeatLocksModule } from './modules/seat-locks/seat-locks.module';
import { ShowsModule } from './modules/shows/shows.module';
import { TicketsModule } from './modules/tickets/tickets.module';
import { TransfersModule } from './modules/transfers/transfers.module';
import { VerifyModule } from './modules/verify/verify.module';
// ── P1 (organizer is live; the rest are placeholders) ──
import { CinemaModule } from './modules/cinema/cinema.module';
import { FnbModule } from './modules/fnb/fnb.module';
import { GroupBookingModule } from './modules/group-booking/group-booking.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OrganizerModule } from './modules/organizer/organizer.module';
import { PayoutsModule } from './modules/payouts/payouts.module';
import { PresaleModule } from './modules/presale/presale.module';
import { WalletPassesModule } from './modules/wallet-passes/wallet-passes.module';
// ── P2 (placeholders) ──
import { FanScoreModule } from './modules/fan-score/fan-score.module';
import { RecommendationsModule } from './modules/recommendations/recommendations.module';

@Module({
  imports: [
    InfraModule,
    CommonModule,
    BotShieldModule,
    PricingModule,
    AuthModule,
    CatalogModule,
    CatalogSyncModule,
    ShowsModule,
    QueueModule,
    SeatLocksModule,
    PaymentsModule,
    BookingsModule,
    TicketsModule,
    TransfersModule,
    ResaleModule,
    VerifyModule,
    ComplianceModule,
    ScannerSyncModule,
    AdminModule,
    JobsModule,
    OrganizerModule,
    PresaleModule,
    GroupBookingModule,
    CinemaModule,
    FnbModule,
    NotificationsModule,
    WalletPassesModule,
    PayoutsModule,
    FanScoreModule,
    RecommendationsModule,
  ],
})
export class AppModule {}
