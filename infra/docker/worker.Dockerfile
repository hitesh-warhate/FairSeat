FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages/config/package.json packages/config/
COPY services/worker/package.json services/worker/
RUN pnpm install --frozen-lockfile --filter @fairseat/worker...

FROM deps AS build
COPY packages/config/ packages/config/
COPY services/worker/ services/worker/
RUN pnpm --filter @fairseat/worker build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/services/worker/package.json ./services/worker/
COPY --from=build /app/services/worker/dist ./services/worker/dist
COPY --from=build /app/services/worker/node_modules ./services/worker/node_modules
CMD ["node", "services/worker/dist/main.js"]
