/**
 * Runtime guardrails for India's 2023 dark-pattern guidelines.
 * Checked in checkout and covered by tests/e2e/specs/no-dark-patterns.spec.ts.
 */
export const DARK_PATTERN_RULES = {
  noPreTickedAddOns: true, // basket sneaking (e.g. pre-ticked ₹1 donation)
  allInPriceFirstScreen: true, // drip pricing
  noFakeCountdowns: true, // false urgency — hold timers must match the real Redis TTL
  noConfirmShaming: true,
} as const;
