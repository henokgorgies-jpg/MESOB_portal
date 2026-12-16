FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
RUN npm ci --workspace=apps/api --include-workspace-root

COPY prisma ./prisma
RUN npx prisma generate

COPY apps/api ./apps/api
RUN npm run build --workspace=apps/api \
  && cp -r node_modules/.prisma /tmp/.prisma \
  && npm prune --omit=dev \
  && mkdir -p node_modules/.prisma \
  && cp -r /tmp/.prisma/. node_modules/.prisma/ \
  && rm -rf /tmp/.prisma \
  && if [ -d /app/apps/api/node_modules ]; then cp -rn /app/apps/api/node_modules/. /app/node_modules/ || true; fi

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache openssl

COPY --from=builder --chown=node:node /app/apps/api/dist ./dist
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/apps/api/package.json ./package.json
COPY --from=builder --chown=node:node /app/prisma ./prisma

USER node
EXPOSE 4000
CMD ["node", "dist/main"]
