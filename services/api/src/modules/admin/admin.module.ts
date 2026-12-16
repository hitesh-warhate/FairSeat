/**
 * AdminModule · P0
 * Trust & safety: fraud review, brand-abuse takedown queue, payments/refunds, organizers, compliance.
 */
import { Module } from '@nestjs/common';
import { ComplianceModule } from '../compliance/compliance.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({ imports: [ComplianceModule], controllers: [AdminController], providers: [AdminService] })
export class AdminModule {}
