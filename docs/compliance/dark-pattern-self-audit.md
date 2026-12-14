# Dark-pattern self-audit (India, CCPA guidelines 2023)

Complete before launch and before every major checkout change.
Automated checks: `tests/e2e/specs/no-dark-patterns.spec.ts`, `services/api/src/modules/compliance`.

| # | Pattern | FairSeat control | Status |
|---|---|---|---|
| 1 | False urgency | Hold timers show the real Redis TTL; no fake "only 2 left" | ☐ |
| 2 | Basket sneaking | No pre-ticked add-ons or donations | ☐ |
| 3 | Confirm shaming | Neutral decline wording | ☐ |
| 4 | Forced action | No forced app install / sign-up to browse | ☐ |
| 5 | Subscription trap | No auto-renewing subscriptions | ☐ |
| 6 | Interface interference | Equal visual weight for accept / decline | ☐ |
| 7 | Bait and switch | Price shown = price charged (`@fairseat/pricing`) | ☐ |
| 8 | Drip pricing | All-in price from the first screen | ☐ |
| 9 | Disguised advertisement | Sponsored listings labelled | ☐ |
| 10 | Nagging | Notification frequency caps | ☐ |
| 11 | Trick question | Plain-language consent | ☐ |
| 12 | SaaS billing | N/A — documented | ☐ |
| 13 | Rogue malware | Signed builds, no third-party ad SDKs | ☐ |
