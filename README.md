# FairSeat — fair tickets for India

> **About this repository:** it shows the platform's **file and folder structure and its documentation**.
> Source files are empty placeholders unless listed under *Published code* below.

> The price you see is the price you pay. Real fans get in before bots. Every ticket is
> verifiable. If you can't go, another fan buys it at face value.

FairSeat is a movie and event ticketing platform built to fix the three failures every
incumbent shares: **on-sales that crash under bots**, **fees added after the fan commits**,
and **tickets leaking to scalpers and fake sellers**.

📂 **Start with [STRUCTURE.md](STRUCTURE.md)** — the full annotated folder map and where every feature lives.

## Monorepo at a glance

| Folder | What lives there |
|---|---|
| [`apps/`](apps) | Everything a person uses — all web apps: fan website, organizer dashboard, admin console, gate scanner, CDN waiting room |
| [`services/`](services) | Backend: the API (NestJS modular monolith) and the background worker (BullMQ) |
| [`packages/`](packages) | Shared code: **pricing** (the one all-in price function), **ticket-token** (rotating QR), contracts, database schema, UI kit, i18n, config |
| [`infra/`](infra) | Docker Compose for local dev, Cloudflare, Terraform, Kubernetes |
| [`tests/`](tests) | k6 load tests for the scale targets and Playwright end-to-end tests |
| [`docs/`](docs) | Architecture, decisions (ADRs), roadmap, compliance |

## Published code

This repository publishes the platform's structure and documentation, plus these code areas:

| Area | What it is |
|---|---|
| Monorepo tooling | `package.json`, pnpm workspace, Turborepo, TypeScript/editor config, `.env.example`, `packages/config` |
| `packages/pricing` | The one all-in pricing function, fee policy and resale fee cap — with tests |
| `packages/ticket-token` | Ed25519 signed, device-bound, 20-second rotating QR tickets and offline gate checks — with tests |
| `packages/contracts` | API request schemas and response types shared by server and clients |
| `packages/db` | PostgreSQL data model (Prisma schema) |
| `infra/docker`, `.github/workflows` | Local Postgres + Redis and the CI pipeline |

Everything else — the API, worker, web apps, gate scanner and UI kit — appears as empty placeholder
files that show the structure only.

## Tech stack

| Layer | Choice |
|---|---|
| Platform | **Web only** — no native mobile apps; the fan site and scanner are installable PWAs |
| Language | TypeScript everywhere (one language across web, API, edge) |
| Monorepo | pnpm workspaces + Turborepo |
| Web apps | **React + Vite** · React Router (pages) · TanStack Query (API data) |
| Gate scanner | React + Vite PWA — phone camera in the browser, offline with IndexedDB |
| Ticket binding | WebCrypto Ed25519 non-extractable key in IndexedDB |
| API | NestJS on Fastify — modular monolith |
| Jobs | BullMQ on Redis |
| Data | PostgreSQL (bookings, money) via Prisma · Redis (queue, seat locks) |
| Edge | Cloudflare Workers (waiting room), Turnstile (bot shield), CDN |
| Payments | Razorpay (cards, UPI, UPI collect for split payments) |
| Messaging | WhatsApp Business API, push, email |
| Testing | Vitest (unit), Playwright (e2e), k6 (load) |

## Run it locally

Requires Node 22+, pnpm 9+ and Docker Desktop (running). Postgres and Redis run in Docker on
ports **5433** and **6380**, so they never clash with databases already installed on your PC.

**First time only**

```powershell
pnpm install
```
```powershell
pnpm infra:up
```
```powershell
pnpm build:packages
```
```powershell
pnpm --filter @fairseat/db deploy
```
```powershell
pnpm db:seed
```

`.env` is created from `.env.example` with fresh dev keys (ticket signing key pair, queue secret).
If you start from a clean checkout, copy `.env.example` to `.env` and generate those keys.

**Every time**

```powershell
pnpm dev
```

| App | URL | Demo sign-in (OTP is shown on screen in dev) |
|---|---|---|
| Fan website | http://localhost:3000 | any 10-digit number starting 6–9 |
| Organizer dashboard | http://localhost:3001 | `9000000001` |
| Admin console | http://localhost:3002 | `9000000000` |
| Gate scanner | http://localhost:3003 | `9000000001` |
| API | http://localhost:4000/v1 | — |

**Tests**

```powershell
pnpm test
```
```powershell
pnpm --filter @fairseat/api test:e2e
```

The e2e journey (API must be running) checks every P0 rule against real Postgres + Redis:
seat holds, no double booking, idempotent payment, device-bound rotating QR, screenshot
rejection, transfer revocation, face-value resale, and automatic refunds.

**Rehearse a big on-sale:** in the organizer dashboard open a waiting-room show → *Live control
room* → *Restart on-sale* (e.g. 2 min) and *Add to queue* (e.g. 500 simulated fans). Then join from
the fan website and watch your random place in line count down.

## Live movie catalogue (TMDB)

FairSeat can list the movies **actually showing in Indian cinemas right now** — real titles,
posters, ratings, genres, cast and Indian certificates — from [TMDB](https://www.themoviedb.org/)'s
free API. Showtimes are scheduled automatically across every cinema screen and priced from the
cinema's published rate card, so the all-in price and fairness rules still apply.

1. Create a free TMDB account and open **Settings → API** to get your key.
2. In `.env`, set **one** of `TMDB_READ_TOKEN=` (API Read Access Token) or `TMDB_API_KEY=` (API Key).
3. Restart the API and worker. The worker syncs at start-up and every 6 hours; admins can also press
   **Sync now** in the admin console → *Live catalogue*.

Each sync imports up to 40 movies (`TMDB_MAX_MOVIES`) and fills 5 showtimes a day, 4 days ahead, on
all 20 screens of the (fictional) Starline network across Mumbai, Pune, Delhi NCR, Bengaluru,
Hyderabad, Chennai and Kolkata. Popular films get more slots; regional-language films get extra
slots in their home cities. Fans choose their city from the 📍 picker in the header.

**Network note (India):** some ISPs (e.g. Jio) block TMDB. Use Cloudflare DNS (`1.1.1.1`). Jio also
resets IPv4 connections to TMDB, so the API connects to TMDB over IPv6 first, falling back to IPv4.

Without a key, the site keeps its demo movies. Once real movies arrive the demo movies are hidden.
To test without a key: `node services/api/test/mock-tmdb.mjs`, then start the API with
`TMDB_BASE_URL=http://localhost:4999/3 TMDB_IMAGE_BASE_URL=http://localhost:4999/t/p TMDB_API_KEY=test`.

*This product uses the TMDB API but is not endorsed or certified by TMDB.*

## What is built (P0) and what is next

| Status | Feature |
|---|---|
| ✅ Built | Fair virtual waiting room — random start order, token-bucket admission, signed admission tokens |
| ✅ Built | Bot shield — phone OTP, rate limits, risk scoring, per-person limits at hold **and** payment, Turnstile hook |
| ✅ Built | Seat locks that expire (8 min, all-or-nothing) + zero double booking (Postgres primary key) |
| ✅ Built | Named, device-bound, 20-second rotating QR tickets; offline gate scanner; public verify page |
| ✅ Built | Face-value resale + waiting list with 10-minute offers and capped seller fee; free transfers |
| ✅ Built | All-in pricing everywhere, published fees page, no add-ons, live dark-pattern audit |
| ✅ Built | Live movie catalogue from TMDB (now playing in India) with auto-scheduled showtimes |
| ✅ Built | Organizer dashboard (events, shows, 24-h tier rule, live control room), admin trust & safety console |
| 🔜 P1 | Verified-fan presale, group booking with split UPI, cinema partner APIs + food, WhatsApp & wallet passes, T+1 payouts, seat-map editor |
| 🔜 P2 | Fan-score priority, recommendations & alerts, regional-language UI |
| ⚙ Production work | Razorpay live keys + Checkout UI, SMS/WhatsApp OTP provider, Turnstile keys, Cloudflare edge queue deployment, k6 load runs |
