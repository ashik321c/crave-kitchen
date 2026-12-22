FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /srv/web
COPY web/package*.json ./
RUN npm ci --no-audit --no-fund
COPY restaurant-erp.html /srv/
COPY web/ ./
RUN DATABASE_URL=postgresql://localhost/build ./node_modules/.bin/prisma generate && node scripts/sync-ui.mjs && ./node_modules/.bin/next build --webpack
ENV NODE_ENV=production
RUN mkdir -p .next/cache && chown -R node:node .next/cache
USER node
CMD ["node","node_modules/next/dist/bin/next","start","-H","0.0.0.0"]
