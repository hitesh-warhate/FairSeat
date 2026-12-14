# FairSeat — Code Structure

This is the map of the whole codebase. Every folder below exists in the repo, and every
feature from the research brief (`Ticketing-Platform-Comparison.pdf`) has one clear home.

**Priorities:** **P0** = first release · **P1** = within 3 months of launch · **P2** = later.

---

## 1. System at a glance

```mermaid
flowchart LR
    subgraph Clients
        WEB[apps/web<br/>Fan website · PWA]
        ORG[apps/organizer<br/>Organizer dashboard]
        ADM[apps/admin<br/>Trust & safety]
        SCN[apps/scanner<br/>Gate scanner · PWA · offline]
    end

    subgraph Edge["Cloudflare edge"]
        Q[apps/queue-edge<br/>Waiting room + Turnstile]
    end

    subgraph Backend
        API[services/api<br/>NestJS modular monolith]
        WRK[services/worker<br/>BullMQ jobs]
    end

    subgraph Data
        PG[(PostgreSQL<br/>bookings · money · tickets)]
        RD[(Redis<br/>queue · seat locks · jobs)]
    end

    subgraph External
        RZP[Razorpay / UPI]
        WA[WhatsApp · Wallet passes]
        CIN[Cinema partner APIs]
    end

    WEB -->|big on-sales| Q
    Q -->|signed admission token| API
    WEB & ORG & ADM --> API
    SCN -.->|sync keys + revocations| API
    API --> PG & RD
    WRK --> PG & RD
    API --> RZP & CIN
    WRK --> WA & RZP
```

---

## 2. Full folder tree

```
FairSeat/
├── README.md                     Project intro, stack, how to run
├── STRUCTURE.md                  ← you are here
├── package.json                  Root scripts (dev, build, test, load tests)
├── pnpm-workspace.yaml           Workspaces: apps/*, services/*, packages/*
├── turbo.json                    Build pipeline
├── tsconfig.base.json            Shared strict TypeScript settings
├── .env.example                  Every environment variable, documented
├── .github/workflows/ci.yml      Lint → typecheck → test → build
│
├── apps/                         ═══ EVERYTHING A PERSON USES — ALL WEB (React + Vite) ═══
│   │
│   │   Every React app has the same shape:
│   │     index.html · vite.config.ts · src/main.tsx (bootstrap)
│   │     src/routes.tsx   ← ONE file listing every page and its URL
│   │     src/layouts/     ← header / nav / footer
│   │     src/pages/<section>/<Name>Page.tsx
│   │     src/components/  · src/features/ · src/lib/
│   │
│   ├── web/                      Fan website · installable PWA                :3000
│   │   └── src/
│   │       ├── routes.tsx
│   │       ├── pages/
│   │       │   ├── discover/     HomePage · MoviesPage · EventsPage
│   │       │   │                 EventDetailsPage (tiers + seat counts shown before sale)
│   │       │   ├── booking/      WaitingRoomPage · SeatSelectionPage (8-min hold)
│   │       │   │                 CheckoutPage (all-in, UPI) · PresaleRegistrationPage (P1)
│   │       │   │                 GroupBookingPage (split UPI, P1)
│   │       │   ├── tickets/      MyTicketsPage · TicketDetailsPage (QR, transfer, return)
│   │       │   │                 MyWaitlistsPage
│   │       │   ├── trust/        VerifyTicketPage (PUBLIC) · FeesPage (PUBLIC fee rate)
│   │       │   └── account/      LoginPage (OTP + Turnstile) · AccountPage
│   │       ├── features/
│   │       │   ├── tickets/RotatingQr.tsx      Screenshot-proof QR, refreshes every 20 s
│   │       │   └── security/device-key.ts      WebCrypto key that binds tickets to this browser
│   │       ├── components/       seat-map · queue-status · price · hold-timer · ticket · group · verify · auth
│   │       ├── lib/              api-client · turnstile · locale
│   │       └── sw.ts             Service worker: tickets work with weak signal at the gate
│   │
│   ├── organizer/                Organizer self-serve dashboard               :3001   (P1)
│   │   └── src/pages/
│   │       ├── overview/         OverviewPage
│   │       ├── events/           EventsPage · CreateEventPage · EventDetailsPage · CreateShowPage
│   │       │                     PriceTiersPage · LiveSalesPage · WaitlistInsightsPage
│   │       ├── venues/           SeatMapEditorPage
│   │       └── operations/       GateScannersPage · PayoutsPage (T+1) · SettingsPage
│   │
│   ├── admin/                    Internal trust & safety console              :3002
│   │   └── src/pages/
│   │       ├── overview/         DashboardPage
│   │       ├── trust-safety/     FraudReviewPage · BrandAbusePage
│   │       ├── operations/       RefundsPage · OrganizersPage
│   │       └── compliance/       CompliancePage
│   │
│   ├── scanner/                  Gate scanner · PWA · works fully OFFLINE     :3003
│   │   └── src/
│   │       ├── pages/            SelectShowPage · ScanPage · SyncPage
│   │       ├── camera/           QrCamera (phone camera in the browser)
│   │       └── offline/          IndexedDB scan store + revocation list, offline verify
│   │
│   └── queue-edge/               Fair waiting room on Cloudflare Workers
│       ├── src/index.ts          Entry: queue join, status polling, admission
│       ├── src/position.ts       Random position for everyone who arrived before on-sale
│       ├── src/admission.ts      Token bucket: admit N fans/sec/show, signed tokens
│       └── public/               Static queue page served from the CDN
│
├── services/                     ═══ BACKEND ═══
│   ├── api/                      NestJS modular monolith (Fastify)            :4000/v1
│   │   └── src/
│   │       ├── main.ts           Bootstrap
│   │       ├── app.module.ts     Registers every feature module
│   │       ├── config/           Typed env
│   │       ├── infra/            Prisma (Postgres), Redis, job queue adapters
│   │       ├── common/
│   │       │   ├── guards/       auth · admission (queue token) · bot-shield · roles
│   │       │   ├── interceptors/ idempotency · audit-log
│   │       │   └── filters/ errors.ts
│   │       └── modules/          ONE FOLDER PER FEATURE (module · controller · service · spec)
│   │           │  ── P0 ──
│   │           ├── auth/         Phone OTP, sessions, device registration
│   │           ├── users/        Profile, locale, DPDP consent
│   │           ├── catalog/      Events, movies, search
│   │           ├── catalog-sync/ Live movies from TMDB → showtimes on every cinema screen
│   │           ├── venues/       Venues, screens, seat layouts, accessible seats
│   │           ├── shows/        Showtimes, on-sale, limits, waiting-room/presale switches
│   │           ├── pricing/      Tier publication 24 h ahead, public fee rate
│   │           ├── queue/        Random positions, admission tokens  (+ queue.keys.ts, admission-token.ts)
│   │           ├── bot-shield/   Turnstile, phone OTP, browser signals, risk scoring
│   │           ├── seat-locks/   Redis SET NX + TTL holds            (+ seat-lock.lua.ts)
│   │           ├── bookings/     Atomic Postgres booking, per-ID limits
│   │           ├── payments/     Razorpay, idempotent capture, auto refund (+ webhook controller)
│   │           ├── tickets/      Named, device-bound tickets, signed credentials
│   │           ├── transfers/    Free transfer to a friend
│   │           ├── resale/       Face-value return + waiting list
│   │           ├── verify/       Public verify-a-ticket API
│   │           ├── compliance/   Dark-pattern guardrails             (+ dark-pattern.rules.ts)
│   │           ├── admin/        Fraud review, brand abuse, moderation
│   │           │  ── P1 ──
│   │           ├── presale/      Verified-fan registration + lottery
│   │           ├── group-booking/ Group cart, split UPI, 10-min hold
│   │           ├── cinema/       Cinema partner adapters             (+ adapters/)
│   │           ├── fnb/          Food pre-order, pickup code
│   │           ├── notifications/ WhatsApp, push, email, SMS
│   │           ├── wallet-passes/ Google / Apple Wallet
│   │           ├── organizer/    Event builder, live sales, staff
│   │           ├── payouts/      T+1 settlements
│   │           ├── scanner-sync/ Keys + revocation lists to gates
│   │           │  ── P2 ──
│   │           ├── fan-score/    Opt-in Spotify / YouTube Music priority
│   │           └── recommendations/ Recommendations + alerts
│   │
│   └── worker/                   Background jobs (BullMQ)
│       └── src/jobs/
│           ├── seat-hold-expiry          (P0)   ├── group-hold-expiry       (P1)
│           ├── payment-reconciliation    (P0)   ├── presale-lottery         (P1)
│           ├── auto-refund               (P0)   ├── notifications-dispatch  (P1)
│           ├── waitlist-matcher          (P0)   ├── wallet-pass-update      (P1)
│           ├── tier-publication          (P0)   ├── payouts-t1              (P1)
│           ├── queue-admitter            (P0)   └── recommendations-train   (P2)
│           └── brand-abuse-monitor       (P0)
│
├── packages/                     ═══ SHARED CODE ═══
│   ├── pricing/                  ★ THE one all-in price function (listing = checkout = receipt)
│   ├── ticket-token/             ★ Ed25519 credential + 20 s rotating proof; offline gate verify
│   ├── contracts/                Zod schemas = the API shape, shared by server and clients
│   ├── db/                       Prisma schema, migrations, seed
│   ├── ui/                       Design tokens + components (AllInPrice, TierTable, Button)
│   ├── i18n/                     Locales: en, hi, mr, ta
│   └── config/                   ESLint / tsconfig presets
│
├── infra/
│   ├── docker/                   docker-compose (Postgres 16 + Redis 7), Dockerfiles
│   ├── cloudflare/               Waiting room, Turnstile, WAF notes
│   ├── terraform/                environments/{dev,staging,prod} + modules
│   └── k8s/                      API + worker deployments, autoscaling
│
├── tests/
│   ├── load/                     k6: queue-arrivals · booking-path · seat-contention · payment-chaos
│   └── e2e/                      Playwright: booking · waiting-room · resale · group · no-dark-patterns
│
└── docs/
    ├── architecture/             overview · booking-flow · ticket-security
    ├── adr/                      Architecture decision records
    ├── compliance/               Dark-pattern self-audit (CCPA 2023 guidelines)
    └── roadmap.md                P0 / P1 / P2 checklist
```

---

## 3. Feature → code map

Where each recommendation from the research brief is implemented.

| Pri | Feature | Edge / client | API module | Worker job | Shared package |
|---|---|---|---|---|---|
| P0 | Fair virtual waiting room | `apps/queue-edge` | `queue` | `queue-admitter` | `contracts/queue` |
| P0 | Bot shield at the door | `queue-edge`, `web/lib/turnstile` | `bot-shield`, `auth` | — | — |
| P0 | Seat locks that expire (8 min) | `web/pages/booking/SeatSelectionPage` | `seat-locks`, `bookings` | `seat-hold-expiry` | `contracts/booking` |
| P0 | Named, device-bound rotating QR | `web/features/tickets`, `web/features/security`, `scanner` | `tickets`, `scanner-sync` | — | **`ticket-token`** |
| P0 | Face-value resale + waiting list | `web/pages/tickets` | `resale`, `transfers` | `waitlist-matcher` | `contracts/resale` |
| P0 | All-in pricing, no dark patterns | `ui/AllInPrice`, `web/pages/trust/FeesPage` | `pricing`, `compliance` | `tier-publication` | **`pricing`** |
| P0 | Zero lost payments | `web/pages/booking/CheckoutPage` | `payments` | `payment-reconciliation`, `auto-refund` | — |
| P0 | Public "verify a ticket" | `web/pages/trust/VerifyTicketPage` | `verify` | `brand-abuse-monitor` | `ticket-token` |
| P0 | Live movie catalogue (TMDB) | `web/pages/discover/MoviesPage`, `admin/pages/catalog` | `catalog-sync` | `sync-movies` (6 h) | `contracts` |
| P1 | Verified-fan presale | `web/pages/booking/PresaleRegistrationPage` | `presale` | `presale-lottery` | — |
| P1 | Group booking, split UPI | `web/pages/booking/GroupBookingPage` | `group-booking` | `group-hold-expiry` | `contracts/groups` |
| P1 | Cinema integration + food | `web/pages/discover/MoviesPage` | `cinema`, `fnb` | — | — |
| P1 | WhatsApp tickets + wallet passes | — | `notifications`, `wallet-passes` | `notifications-dispatch`, `wallet-pass-update` | — |
| P1 | Organizer self-serve | `apps/organizer` | `organizer`, `payouts` | `payouts-t1` | — |
| P2 | Fan-score priority (opt-in) | `web/pages/account/AccountPage` | `fan-score` | — | — |
| P2 | Recommendations + alerts | — | `recommendations` | `recommendations-train` | — |
| P2 | Accessibility + regional languages | seat-map accessible flags | `venues` | — | `i18n` |

---

## 4. Rules that keep the code clean

1. **One pricing function.** Any code that shows or charges a price imports `@fairseat/pricing`. Never compute fees anywhere else.
2. **Modules own their data.** An API module never reads another module's tables; it calls that module's exported service.
3. **API shape lives in `@fairseat/contracts`.** Server and clients import the same Zod schemas, so they can't drift.
4. **Money is integer paise.** No floating-point rupees anywhere.
5. **Every state-changing payment/booking call is idempotent** (`Idempotency-Key` header).
6. **Seat holds live in Redis, bookings in Postgres.** A booking only commits from a valid hold.
7. **Each file's header states its priority and purpose**, so a reader knows why it exists.

## 5. What we deliberately do not build

No surge / dynamic pricing · no resale above face value · no NFT / blockchain tickets ·
no exclusive-only deals. See `docs/adr/`.

## 6. Platform: web only

There are no native mobile apps. Fans use the website on any phone or laptop, and can install it
as a PWA. The gate scanner is also a web app that uses the phone camera in the browser and works
offline. Tickets are bound to the browser with a WebCrypto key that cannot be copied out of it.
