# Roadmap

## P0 — first release
- [x] Fair virtual waiting room (`apps/queue-edge`, `api/queue`)
- [x] Bot shield at the door (`api/bot-shield`, Turnstile, attestation, OTP)
- [x] Seat locks that expire after 8 min (`api/seat-locks`)
- [x] Named, device-bound, rotating QR tickets (`packages/ticket-token`, `apps/scanner`)
- [x] Face-value resale and waiting list (`api/resale`, `worker/waitlist-matcher`)
- [x] All-in pricing with no dark patterns (`packages/pricing`, `api/compliance`, `/fees`)
- [ ] Load tests pass: 13 M arrivals, 500 k concurrent, zero double bookings, zero lost payments

## P1 — within 3 months of launch
- [ ] Verified-fan pre-registration (`api/presale`)
- [ ] Group booking with split UPI (`api/group-booking`)
- [ ] Cinema integration + food pre-order (`api/cinema`, `api/fnb`)
- [ ] WhatsApp tickets + wallet passes (`api/notifications`, `api/wallet-passes`)
- [ ] Organizer self-serve dashboard (`apps/organizer`, `api/payouts`)

## P2 — later
- [ ] Fan-score priority, opt-in (`api/fan-score`)
- [ ] Recommendations and alerts (`api/recommendations`)
- [ ] Accessibility + regional languages (`packages/i18n`, accessible seats)
