import { describe, expect, it, vi } from 'vitest';

vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));

import { ComplianceService } from './compliance.service';
import { PricingService } from '../pricing/pricing.service';

describe('ComplianceService', () => {
  it('passes automated dark-pattern checks when tiers are published early and resale stays at face value', async () => {
    const db = {
      show: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 's1',
            onSaleAt: new Date(Date.now() - 3600_000),
            tiersPublishedAt: new Date(Date.now() - 30 * 3600_000),
          },
        ]),
      },
      resaleListing: {
        findMany: vi.fn().mockResolvedValue([{ ticketId: 't1', facePaise: 500_00 }]),
      },
      ticket: {
        findMany: vi.fn().mockResolvedValue([{ id: 't1', facePaise: 500_00 }]),
      },
    };

    const compliance = new ComplianceService(db as never, new PricingService(db as never));
    const checks = await compliance.audit();

    expect(checks.find((c) => c.id === 'tier-disclosure')?.status).toBe('PASS');
    expect(checks.find((c) => c.id === 'resale-cap')?.status).toBe('PASS');
    expect(checks.find((c) => c.id === 'drip-pricing')?.status).toBe('PASS');
  });

  it('flags late tier publication and above-face-value resale listings as FAIL', async () => {
    const db = {
      show: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 's-late',
            onSaleAt: new Date(Date.now() - 1000),
            tiersPublishedAt: null,
          },
        ]),
      },
      resaleListing: {
        findMany: vi.fn().mockResolvedValue([{ ticketId: 't1', facePaise: 900_00 }]),
      },
      ticket: {
        findMany: vi.fn().mockResolvedValue([{ id: 't1', facePaise: 500_00 }]),
      },
    };

    const compliance = new ComplianceService(db as never, new PricingService(db as never));
    const checks = await compliance.audit();

    expect(checks.find((c) => c.id === 'tier-disclosure')?.status).toBe('FAIL');
    expect(checks.find((c) => c.id === 'resale-cap')?.status).toBe('FAIL');
  });
});
