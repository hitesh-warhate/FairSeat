import { describe, expect, it } from 'vitest';
import { allInPrice, cartTotal, DEFAULT_FEE_POLICY, resaleSellerFee } from './index';

const policy = { feeRateBps: 500, feeFixedPaise: 0, feeTaxBps: 1800, ticketTaxBps: 0 };

describe('allInPrice', () => {
  it('includes fee and fee tax, rounded down to a whole rupee in the fan’s favour', () => {
    const p = allInPrice(100_00, policy); // raw 105.90
    expect(p.allInPaise).toBe(105_00);
    expect(p.feeTaxPaise).toBe(90);
    expect(p.feePaise).toBe(4_10); // FairSeat absorbs the 90 paise
    expect(p.basePaise + p.ticketTaxPaise + p.feePaise + p.feeTaxPaise).toBe(p.allInPaise);
  });

  it('always returns whole rupees with the default policy', () => {
    for (const r of [180, 240, 450, 599, 999, 1800, 3500, 7500]) {
      const p = allInPrice(r * 100, DEFAULT_FEE_POLICY);
      expect(p.allInPaise % 100).toBe(0);
      expect(p.allInPaise).toBeGreaterThan(r * 100);
    }
  });

  it('cart total equals the sum of displayed prices (listing = checkout)', () => {
    const one = allInPrice(240_00, DEFAULT_FEE_POLICY).allInPaise;
    expect(cartTotal([{ basePaise: 240_00, quantity: 3 }], DEFAULT_FEE_POLICY)).toBe(one * 3);
  });

  it('caps the resale fee at ₹100', () => {
    expect(resaleSellerFee(1000_00)).toBe(50_00);
    expect(resaleSellerFee(9000_00)).toBe(100_00);
  });
});
