import { describe, expect, it } from 'vitest';
import { allInPrice, cartTotal, DEFAULT_FEE_POLICY, formatInr, resaleSellerFee } from './index';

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

  it('handles zero-price (free) tickets and fixed per-ticket fees', () => {
    expect(allInPrice(0, DEFAULT_FEE_POLICY).allInPaise).toBe(0);
    const fixed = allInPrice(200_00, { feeRateBps: 0, feeFixedPaise: 15_00, feeTaxBps: 1800, ticketTaxBps: 0 });
    expect(fixed.allInPaise).toBe(217_00); // 200 + 15 + 2.70 = 217.70 -> rounded down to 217
    expect(fixed.basePaise + fixed.ticketTaxPaise + fixed.feePaise + fixed.feeTaxPaise).toBe(fixed.allInPaise);
  });

  it('rejects negative or non-integer paise', () => {
    expect(() => allInPrice(-100, DEFAULT_FEE_POLICY)).toThrow();
    expect(() => allInPrice(100.5, DEFAULT_FEE_POLICY)).toThrow();
  });

  it('cart total equals the sum of displayed prices across multiple tiers (listing = checkout)', () => {
    const a = allInPrice(240_00, DEFAULT_FEE_POLICY).allInPaise;
    const b = allInPrice(599_00, DEFAULT_FEE_POLICY).allInPaise;
    expect(
      cartTotal(
        [
          { basePaise: 240_00, quantity: 3 },
          { basePaise: 599_00, quantity: 2 },
        ],
        DEFAULT_FEE_POLICY,
      ),
    ).toBe(a * 3 + b * 2);
  });

  it('caps the resale fee at ₹100', () => {
    expect(resaleSellerFee(1000_00)).toBe(50_00);
    expect(resaleSellerFee(9000_00)).toBe(100_00);
  });

  it('formats integer rupee amounts without decimals and fractional paise with two decimals', () => {
    expect(formatInr(1237_00)).toBe('₹1,237');
    expect(formatInr(1237_50)).toBe('₹1,237.50');
  });
});
