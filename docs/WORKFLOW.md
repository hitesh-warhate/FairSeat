# How FairSeat works today

This page describes the working platform as it stands: what each app does, how a booking
flows through the system, and what runs in the background.

## 1. The big picture

```mermaid
flowchart LR
  subgraph Apps["React apps (Vite)"]
    W[Fan website :3000]
    O[Organizer :3001]
    A[Admin :3002]
    S[Gate scanner :3003]
  end
  API[FairSeat API<br/>NestJS + Fastify :4000]
  WK[Worker<br/>BullMQ jobs]
  R[(Redis<br/>queue, seat locks, sessions)]
  P[(PostgreSQL<br/>users, shows, bookings, tickets)]
  T[TMDB<br/>live movies]
  RZ[Razorpay<br/>payments]

  W --> API
  O --> API
  A --> API
  S -. sync before doors .-> API
  API --> R
  API --> P
  WK --> R
  WK --> P
  WK --> T
  API --> RZ
```

- Every app talks **only** to the API. All fairness rules are enforced there, never in the browser.
- **Redis** holds short-lived state (queue positions, 8-minute seat holds, OTP sessions).
- **PostgreSQL** is the permanent record. A unique key on `(showId, seatId)` makes a double sale impossible.

## 2. The fan journey

```mermaid
flowchart LR
  L[Sign in with phone OTP] --> Q{Big sale?}
  Q -- yes --> WR[Waiting room<br/>random order]
  Q -- no --> SM
  WR --> SM[Pick seats]
  SM --> H[Seats held 8 min<br/>all-or-nothing]
  H --> C[Checkout<br/>all-in price]
  C --> PAY[Pay]
  PAY --> TK[Ticket with<br/>rotating QR]
  TK --> G[Gate scan<br/>works offline]
  TK -. can't go .-> RS[Face-value resale<br/>to waiting list]
```

| Step | What happens | Where in the code |
|---|---|---|
| Sign in | Phone + OTP; rate limits and a bot risk score | `services/api/src/modules/auth`, `bot-shield` |
| Browse | Pick a city; movies come from TMDB, events from organizers | `apps/web/src/pages/discover`, `modules/catalog` |
| Waiting room | Everyone who arrives before opening gets a **random** place; later arrivals join in order. Fans are admitted at a steady rate and get a signed admission token | `modules/queue` |
| Hold seats | A Redis Lua script locks all chosen seats or none, for 8 minutes | `modules/seat-locks` |
| Checkout | Price shown = price paid (fee + GST included, rounded down in the fan's favour) | `packages/pricing`, `modules/pricing` |
| Pay | Idempotent booking; late or conflicting payments are refunded automatically | `modules/bookings`, `modules/payments` |
| Ticket | Server signs the ticket (Ed25519); the fan's device signs a fresh QR every 20 seconds, so screenshots fail | `packages/ticket-token`, `apps/web/src/features` |
| Gate | Scanner downloads the show list before doors, then checks signature, show, revision and device offline; a second scan is refused | `apps/scanner`, `modules/scanner-sync` |
| Can't go | Return the ticket: the next fan on the waiting list gets 10 minutes to buy it at face value; the seller is refunded minus a capped fee (max ₹100) | `modules/resale`, `modules/transfers` |
| Verify | Anyone can check whether a ticket is genuine | `apps/web/src/pages/trust`, `modules/verify` |

## 3. Background jobs (worker)

| Job | Every | Purpose |
|---|---|---|
| `expire-bookings` | 15 s | Release seats from unpaid bookings |
| `expire-resale-offers` | 15 s | Pass unanswered resale offers to the next fan |
| `payment-reconciliation` | 60 s | Match payments to bookings and refund mismatches |
| `sync-movies` | 6 h | Pull "now playing" (India) from TMDB and schedule showtimes per city, weighted by regional language |

## 4. Organizer and admin

- **Organizer console:** create events and shows, publish price tiers (at least 24 hours before sale), watch live sales and the waiting room, manage venues, gate scanners and payouts.
- **Admin console:** fraud review, brand-abuse reports, refunds, organizer approval, compliance checks against dark-pattern rules, and the live movie catalogue sync.

## 5. Running it locally

```bash
pnpm install
pnpm infra:up          # Postgres :5433, Redis :6380 (Docker)
cp .env.example .env   # fill in your own values; never commit .env
pnpm db:migrate && pnpm db:seed
pnpm dev
```

Demo accounts (development only): admin `9000000000`, organizer `9000000001`. In dev mode the OTP code is returned by the API.
