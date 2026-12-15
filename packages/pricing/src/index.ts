/**
 * @fairseat/pricing — the ONE pricing function (P0: all-in pricing, no dark patterns).
 * Every surface (listing, seat map, checkout, receipt) must call this. Never re-implement.
 * All amounts are integer paise.
 */

/** Published fee policy. Values are shown on the public /fees page. */
export interface FeePolicy {
  /** Platform fee as basis points of the base price (e.g. 500 = 5%). */
  feeRateBps: number;
  /** Optional fixed fee per ticket, in paise. */
  feeFixedPaise: number;
  /** Tax on the platform fee, basis points (GST). */
  feeTaxBps: number;
  /** Tax on the ticket itself, basis points. Rates are configured and reviewed by finance. */
  ticketTaxBps: number;
}

export interface PriceBreakdown {
  basePaise: number;
  ticketTaxPaise: number;
  feePaise: number;
  feeTaxPaise: number;
  /** The only number shown as "the price". */
  allInPaise: number;
}

const bps = (amount: number, rate: number) => Math.round((amount * rate) / 10_000);

export function allInPrice(basePaise: number, policy: FeePolicy): PriceBreakdown {
  if (!Number.isInteger(basePaise) || basePaise < 0) {
    throw new Error('basePaise must be a non-negative integer');
  }
  const ticketTaxPaise = bps(basePaise, policy.ticketTaxBps);
  let feePaise = bps(basePaise, policy.feeRateBps) + policy.feeFixedPaise;
  const feeTaxPaise = bps(feePaise, policy.feeTaxBps);
  // Round the all-in price DOWN to a whole rupee; FairSeat absorbs the paise from its own fee.
  // The fan never pays more than the computed price, and every price reads cleanly (₹1,237, not ₹1,237.76).
  const raw = basePaise + ticketTaxPaise + feePaise + feeTaxPaise;
  const rounding = Math.min(raw % 100, feePaise);
  feePaise -= rounding;
  return {
    basePaise,
    ticketTaxPaise,
    feePaise,
    feeTaxPaise,
    allInPaise: raw - rounding,
  };
}

/** Total for a cart. No pre-ticked add-ons: extras must be explicitly passed in by the fan. */
export function cartTotal(lines: Array<{ basePaise: number; quantity: number }>, policy: FeePolicy) {
  return lines.reduce((sum, l) => sum + allInPrice(l.basePaise, policy).allInPaise * l.quantity, 0);
}

/**
 * The platform's published fee policy — shown verbatim on the public /fees page.
 * Changing this is a public, announced change, never a silent one.
 */
export const DEFAULT_FEE_POLICY: FeePolicy = {
  feeRateBps: 500, // 5% platform fee
  feeFixedPaise: 0,
  feeTaxBps: 1800, // 18% GST on the platform fee
  ticketTaxBps: 1800, // 18% GST on the ticket
};

/** Face-value resale: seller gets face value back minus a small capped fee. Buyer pays face value. */
export const RESALE_FEE_BPS = 500; // 5%
export const RESALE_FEE_CAP_PAISE = 100_00; // never more than ₹100 per ticket

export function resaleSellerFee(facePaise: number): number {
  return Math.min(Math.round((facePaise * RESALE_FEE_BPS) / 10_000), RESALE_FEE_CAP_PAISE);
}

export function formatInr(paise: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}
