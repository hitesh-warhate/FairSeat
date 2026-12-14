# @fairseat/api

NestJS **modular monolith** on Fastify. One deployable for speed of delivery; each feature
is a module in `src/modules/<name>` with its own controller, service and tests, so any hot
module (queue, seat-locks) can be split into its own service later without rewrites.
See `docs/adr/0001-modular-monolith.md`.

```
src/
├── main.ts              Bootstrap (Fastify, /v1 prefix)
├── app.module.ts        Registers every feature module
├── config/              Typed env
├── infra/               Postgres (Prisma), Redis, job queue adapters
├── common/              Guards (auth, admission, bot-shield, roles), interceptors, errors
└── modules/             One folder per feature — header comment states priority (P0/P1/P2)
```
