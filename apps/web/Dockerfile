FROM node:20-alpine AS builder
WORKDIR /app

ARG NEXT_PUBLIC_API_URL=""
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_YOUTUBE_PLAYLIST_ID=""
ENV NEXT_PUBLIC_YOUTUBE_PLAYLIST_ID=$NEXT_PUBLIC_YOUTUBE_PLAYLIST_ID

COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/package.json
RUN npm ci --workspace=apps/web --include-workspace-root

COPY apps/web ./apps/web
RUN npm run build --workspace=apps/web \
  && npm prune --omit=dev \
  && if [ -d /app/apps/web/node_modules ]; then cp -rn /app/apps/web/node_modules/. /app/node_modules/ || true; fi

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/apps/web/.next ./.next
COPY --from=builder --chown=node:node /app/apps/web/public ./public
COPY --from=builder --chown=node:node /app/apps/web/next.config.js ./next.config.js
COPY --from=builder --chown=node:node /app/apps/web/package.json ./package.json
COPY --from=builder --chown=node:node /app/node_modules ./node_modules

USER node
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3000"]
