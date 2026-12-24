FROM node:24-slim AS base
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1
RUN corepack enable

# Cuts the repository down to one app and the packages it uses, with their part of the lockfile.
# A change anywhere else leaves this output, and so the app's image, as it was.
FROM base AS prune
ARG APP
COPY . .
RUN pnpm dlx "turbo@$(node -p "require('./package.json').devDependencies.turbo")" prune "$APP" --docker

# What the image is made from. CI hashes it to tell whether the app needs a new image at all.
FROM scratch AS inputs
COPY --from=prune /repo/out /
COPY Dockerfile /

FROM base AS build
ARG APP
COPY --from=prune /repo/out/json/ ./
RUN pnpm install --frozen-lockfile
COPY --from=prune /repo/out/full/ ./
RUN pnpm turbo run build --filter="$APP" && mkdir /data

# Node and nothing else: no shell, no npm. It runs as a user without rights, number 65532.
FROM gcr.io/distroless/nodejs24-debian13:nonroot AS runtime
LABEL org.opencontainers.image.source=https://github.com/GelioSpace/website \
  org.opencontainers.image.vendor=Geliospace
WORKDIR /app
ENV NODE_ENV=production
# Named volumes can inherit this ownership; for a folder of the host see the keeper in compose.yaml.
COPY --from=build --chown=65532:65532 /data /data

FROM runtime AS web
ENV NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static
EXPOSE 3000
# Last, so that a new commit by itself rebuilds nothing above.
ARG COMMIT=unknown
ENV COMMIT=$COMMIT
LABEL org.opencontainers.image.revision=$COMMIT
CMD ["apps/web/server.js"]

FROM runtime AS keeper
COPY --from=build /repo/apps/keeper/dist/main.js ./apps/keeper/dist/
COPY --from=build /repo/packages/database/migrations ./packages/database/migrations
VOLUME /data
ARG COMMIT=unknown
LABEL org.opencontainers.image.revision=$COMMIT
CMD ["apps/keeper/dist/main.js"]

# Keeps the migrations only to check that the keeper has applied them. The stickers are for /qr.
FROM runtime AS bot
COPY --from=build /repo/apps/bot/dist/polling.js ./apps/bot/dist/
COPY --from=build /repo/apps/miniapp/dist ./apps/miniapp/dist
COPY --from=build /repo/apps/bot/stickers/layout.json /repo/apps/bot/stickers/*.pdf /repo/apps/bot/stickers/*.png ./apps/bot/stickers/
COPY --from=build /repo/packages/database/migrations ./packages/database/migrations
VOLUME /data
EXPOSE 3010
ARG COMMIT=unknown
LABEL org.opencontainers.image.revision=$COMMIT
CMD ["apps/bot/dist/polling.js"]
