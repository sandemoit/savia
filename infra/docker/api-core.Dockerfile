# ==========================================
# SAVIA API Core — Production Dockerfile
# ==========================================

FROM node:20-slim AS builder

WORKDIR /app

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
COPY apps/api-core/ ./apps/api-core/

ENV DATABASE_URL="postgresql://postgres:postgres@localhost:5432/postgres"

RUN cd packages/database && npx prisma generate --schema=./prisma/schema.prisma

FROM node:20-slim AS runtime

WORKDIR /app

# OpenSSL untuk Prisma runtime
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/api-core ./apps/api-core
COPY --from=builder /app/package.json ./package.json

ENV NODE_ENV=production

WORKDIR /app/apps/api-core

CMD ["node", "src/index.js"]
