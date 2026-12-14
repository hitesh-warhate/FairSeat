# @fairseat/pricing

**P0 · All-in pricing with no dark patterns.**

One function computes every price a fan sees. The listing page, seat map, checkout and
receipt all call `allInPrice()`, so the first price shown is always the price paid.

Rules enforced here:
- Fees and taxes are inside the displayed price — never added at checkout (no drip pricing).
- Fee rate comes from a published `FeePolicy` (also shown on the public `/fees` page).
- No surge / dynamic pricing: prices come only from fixed tiers published 24 h before sale.
- All money is integer **paise** — never floating point.
