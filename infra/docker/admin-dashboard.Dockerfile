# ==========================================
# SAVIA Admin Dashboard - Production Dockerfile
# ==========================================

FROM node:20-slim AS deps

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/admin-dashboard/package.json ./apps/admin-dashboard/

RUN npm ci --workspace=apps/admin-dashboard

FROM node:20-slim AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/admin-dashboard/package.json ./apps/admin-dashboard/package.json
COPY apps/admin-dashboard ./apps/admin-dashboard

RUN cd apps/admin-dashboard && npm run build

FROM node:20-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/apps/admin-dashboard/.next/standalone ./
COPY --from=builder /app/apps/admin-dashboard/.next/static ./apps/admin-dashboard/.next/static
COPY --from=builder /app/apps/admin-dashboard/.next/static ./.next/static
COPY --from=builder /app/apps/admin-dashboard/public ./apps/admin-dashboard/public
COPY --from=deps /app/node_modules ./node_modules

EXPOSE 3000

CMD ["sh", "-c", "if [ -f /app/apps/admin-dashboard/server.js ]; then node /app/apps/admin-dashboard/server.js; elif [ -f /app/server.js ]; then node /app/server.js; else echo 'No Next server.js found'; find /app -maxdepth 4 -name server.js; exit 1; fi"]
