# ADR 0001 — Modular monolith for the API

**Decision:** one NestJS service with strict feature modules, plus a separate worker and edge queue.
**Why:** fastest path to a correct P0; transactions across bookings/payments/tickets stay simple.
The traffic spike is handled by the edge queue, not by splitting services.
**Later:** `queue` and `seat-locks` can be extracted unchanged if needed.
