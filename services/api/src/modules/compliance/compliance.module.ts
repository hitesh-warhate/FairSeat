/**
 * ComplianceModule · P0
 * Dark-pattern guardrails and the live CCPA self-audit shown in the admin console.
 */
import { Module } from '@nestjs/common';
import { ComplianceService } from './compliance.service';

@Module({ providers: [ComplianceService], exports: [ComplianceService] })
export class ComplianceModule {}
