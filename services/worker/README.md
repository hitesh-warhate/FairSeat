# @fairseat/worker

Runs scheduled background jobs on BullMQ (Redis). The worker owns the **schedule**
(repeatables, retries, back-off); the API owns the **logic** at `POST /v1/internal/jobs/:name`,
protected by the `INTERNAL_JOB_SECRET` header.

| Job | Every | Priority | Purpose |
|---|---|---|---|
| `expire-bookings` | 15 s | P0 | Mark unpaid bookings EXPIRED after the 8-minute hold |
| `expire-resale-offers` | 15 s | P0 | Pass unanswered face-value offers to the next fan |
| `payment-reconciliation` | 60 s | P0 | Close unpaid orders on expired bookings |

The job list lives in `src/jobs.ts`.
