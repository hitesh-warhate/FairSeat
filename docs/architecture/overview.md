# Architecture overview

## Components
| Component | Runs on | Job |
|---|---|---|
| `apps/queue-edge` | Cloudflare Workers + CDN | Absorbs on-sale spikes; random positions; admits N fans/sec |
| `services/api` | Containers, autoscaled | All business logic, one module per feature |
| `services/worker` | Containers | Expiry, refunds, waitlist matching, notifications, payouts |
| PostgreSQL | Managed, primary + replicas | Source of truth: bookings, payments, tickets, payouts |
| Redis | Managed cluster | Queue positions, seat locks (TTL), rate limits, job queues |

## Scale targets (must pass load tests before the first big sale)
- **13 million arrivals** in the first minutes — served by the CDN queue page, never the API.
- **500,000 concurrent requests** on the booking path after admission.
- **Zero double-booked seats** and **zero lost payments**.

## Why it doesn't crash like a linear queue
1. The queue page is static on the CDN; arrivals cost the origin nothing.
2. Positions are randomised for everyone who arrived before on-sale, so refreshing and bot swarms gain nothing.
3. Only admitted fans (signed token) can reach the booking API, at a controlled rate per show.
4. Seat contention is resolved in Redis with atomic Lua, not in Postgres row locks.
