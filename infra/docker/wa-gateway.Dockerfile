# ==========================================
# SAVIA WA Gateway — Production Dockerfile
# ==========================================

FROM node:20-slim AS builder

WORKDIR /app

RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/queue/package.json ./packages/queue/
COPY packages/database/package.json ./packages/database/
COPY packages/prompt-engine/package.json ./packages/prompt-engine/
COPY packages/ai-provider/package.json ./packages/ai-provider/
COPY apps/wa-gateway/package.json ./apps/wa-gateway/
COPY apps/api-core/package.json ./apps/api-core/
COPY apps/scheduler/package.json ./apps/scheduler/

RUN npm ci --workspaces

COPY packages/ ./packages/
COPY apps/wa-gateway/ ./apps/wa-gateway/

FROM node:20-slim AS runtime

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/wa-gateway ./apps/wa-gateway
COPY --from=builder /app/package.json ./package.json

ENV NODE_ENV=production

VOLUME ["/app/auth_state"]

WORKDIR /app/apps/wa-gateway

CMD ["node", "src/index.js"]
