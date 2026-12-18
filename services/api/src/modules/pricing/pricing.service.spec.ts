import { describe, expect, it, vi } from 'vitest';

vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));

import { allInPrice, DEFAULT_FEE_POLICY } from '@fairseat/pricing';
import { PricingService } from './pricing.service';

describe('PricingService', () => {
  const service = new PricingService({} as never);

  it('delegates price calculation to @fairseat/pricing default policy', () => {
    expect(service.price(500_00)).toEqual(allInPrice(500_00, DEFAULT_FEE_POLICY));
  });

  it('requires tier publication at least 24 hours before on-sale', () => {
    const onSaleAt = new Date('2027-02-01T10:00:00Z');
    const twentyFourHoursEarlier = new Date('2027-01-31T10:00:00Z');
    const twentyThreeHoursEarlier = new Date('2027-01-31T11:00:00Z');

    expect(service.tiersPublishedInTime({ tiersPublishedAt: null, onSaleAt })).toBe(false);
    expect(service.tiersPublishedInTime({ tiersPublishedAt: twentyThreeHoursEarlier, onSaleAt })).toBe(false);
    expect(service.tiersPublishedInTime({ tiersPublishedAt: twentyFourHoursEarlier, onSaleAt })).toBe(true);
  });

  it('exposes the public /fees disclosure matching DEFAULT_FEE_POLICY', () => {
    const fees = service.fees();
    expect(fees.feeRatePercent).toBe(5);
    expect(fees.ticketTaxPercent).toBe(18);
    expect(fees.resaleFeeCapPaise).toBe(100_00);
    expect(fees.example).toEqual(service.price(500_00));
  });
});
