import { describe, expect, it, vi } from 'vitest';

vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));
vi.mock('../compliance/compliance.service', () => ({
  ComplianceService: class {},
}));

import { AdminService } from './admin.service';

describe('AdminService', () => {
  it('summarizes overview counts, totals, and compliance breakdown', async () => {
    const db = {
      user: { count: vi.fn().mockResolvedValueOnce(100).mockResolvedValueOnce(2) },
      booking: {
        count: vi.fn().mockResolvedValueOnce(40).mockResolvedValueOnce(3),
        aggregate: vi.fn().mockResolvedValue({ _sum: { allInPaise: 50_000_00, feePaise: 2_500_00 } }),
      },
      ticket: { count: vi.fn().mockResolvedValue(65) },
      payment: { aggregate: vi.fn().mockResolvedValue({ _sum: { refundedPaise: 1_000_00 }, _count: { _all: 1 } }) },
      resaleListing: { count: vi.fn().mockResolvedValue(4) },
      waitlistEntry: { count: vi.fn().mockResolvedValue(9) },
      brandAbuseReport: { count: vi.fn().mockResolvedValue(1) },
    };
    const complianceSvc = {
      audit: vi.fn().mockResolvedValue([{ status: 'PASS' }, { status: 'FAIL' }, { status: 'MANUAL' }]),
    };

    const svc = new AdminService(db as never, complianceSvc as never);
    const overview = await svc.overview();

    expect(overview).toMatchObject({
      users: 100,
      confirmedBookings: 40,
      grossPaise: 50_000_00,
      platformFeesPaise: 2_500_00,
      riskyAccounts: 2,
      compliance: { pass: 1, fail: 1, manual: 1 },
    });
  });

  it('masks user phones in fraud review and throws NOT_FOUND for missing brand-abuse reports', async () => {
    const db = {
      user: { findMany: vi.fn().mockResolvedValue([{ id: 'u1', name: 'Bot', phone: '9876543210', riskScore: 15, createdAt: new Date('2027-01-01T00:00:00Z') }]) },
      auditLog: { findMany: vi.fn().mockResolvedValue([]) },
      ticket: { count: vi.fn().mockResolvedValue(2) },
      device: { count: vi.fn().mockResolvedValue(1) },
      brandAbuseReport: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const svc = new AdminService(db as never, {} as never);

    const fraud = await svc.fraud();
    expect(fraud.accounts[0]?.phoneMasked).toBe('******3210');
    await expect(svc.updateBrandAbuse('missing', 'RESOLVED')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
