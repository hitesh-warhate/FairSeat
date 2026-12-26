FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages/config/package.json packages/config/
COPY packages/contracts/package.json packages/contracts/
COPY packages/db/package.json packages/db/
COPY packages/pricing/package.json packages/pricing/
COPY packages/ticket-token/package.json packages/ticket-token/
COPY services/api/package.json services/api/
RUN pnpm install --frozen-lockfile --filter @fairseat/api...

FROM deps AS build
COPY packages/ packages/
COPY services/api/ services/api/
RUN pnpm --filter @fairseat/db build && pnpm --filter @fairseat/pricing --filter @fairseat/ticket-token --filter @fairseat/contracts build && pnpm --filter @fairseat/api build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/services/api/package.json ./services/api/
COPY --from=build /app/services/api/dist ./services/api/dist
COPY --from=build /app/services/api/node_modules ./services/api/node_modules
EXPOSE 4000
CMD ["node", "services/api/dist/main.js"]
