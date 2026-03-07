# ==========================================
# SAVIA API Core — Dockerfile (Prisma 6)
# ==========================================
FROM node:20-alpine AS base

WORKDIR /app

# Copy semua package.json dulu (untuk cache layer)
COPY package.json package-lock.json ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/queue/package.json ./packages/queue/
COPY packages/database/package.json ./packages/database/
COPY packages/prompt-engine/package.json ./packages/prompt-engine/
COPY packages/ai-provider/package.json ./packages/ai-provider/
COPY apps/wa-gateway/package.json ./apps/wa-gateway/
COPY apps/api-core/package.json ./apps/api-core/
COPY apps/scheduler/package.json ./apps/scheduler/

# Install semua dependencies
RUN npm ci

# Copy source code
COPY packages/shared-types/ ./packages/shared-types/
COPY packages/queue/ ./packages/queue/
COPY packages/database/ ./packages/database/
COPY packages/prompt-engine/ ./packages/prompt-engine/
COPY packages/ai-provider/ ./packages/ai-provider/
COPY apps/api-core/ ./apps/api-core/

# Generate Prisma client (Prisma 6: url ada di schema, langsung jalan)
RUN npx prisma generate --schema=packages/database/prisma/schema.prisma

WORKDIR /app/apps/api-core

CMD ["node", "src/index.js"]
