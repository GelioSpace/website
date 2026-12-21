FROM node:24-slim AS build
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile
RUN pnpm turbo run build && mkdir /data

# Node and nothing else: no shell, no npm. It runs as a user without rights, number 65532.
FROM gcr.io/distroless/nodejs24-debian13:nonroot AS runtime
LABEL org.opencontainers.image.source=https://github.com/GelioSpace/website \
  org.opencontainers.image.vendor=Geliospace
WORKDIR /app
ENV NODE_ENV=production
# An empty volume takes its owner from the first image that mounts it.
COPY --from=build --chown=65532:65532 /data /data

FROM runtime AS web
ENV NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static
EXPOSE 3000
# Last, so that a new commit by itself rebuilds nothing above.
ARG COMMIT=unknown
ENV COMMIT=$COMMIT
CMD ["apps/web/server.js"]

FROM runtime AS keeper
COPY --from=build /repo/apps/keeper/dist/main.js ./apps/keeper/dist/
COPY packages/database/migrations ./packages/database/migrations
VOLUME /data
CMD ["apps/keeper/dist/main.js"]

# Keeps the migrations only to check that the keeper has applied them.
FROM runtime AS bot
COPY --from=build /repo/apps/bot/dist/polling.js ./apps/bot/dist/
COPY packages/database/migrations ./packages/database/migrations
VOLUME /data
CMD ["apps/bot/dist/polling.js"]
