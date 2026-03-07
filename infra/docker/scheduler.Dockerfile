# ==========================================
# SAVIA Scheduler — Production Dockerfile
# Multi-stage build: builder → runtime
# ==========================================

# === Stage 1: Builder ===
FROM node:20-alpine AS builder

WORKDIR /app

# Copy semua package.json (workspace-aware)
COPY package.json package-lock.json ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/queue/package.json ./packages/queue/
COPY packages/database/package.json ./packages/database/
COPY packages/prompt-engine/package.json ./packages/prompt-engine/
COPY packages/ai-provider/package.json ./packages/ai-provider/
COPY apps/wa-gateway/package.json ./apps/wa-gateway/
COPY apps/api-core/package.json ./apps/api-core/
COPY apps/scheduler/package.json ./apps/scheduler/

# Install semua dependencies (termasuk devDeps untuk prisma)
RUN npm ci --workspaces

# Copy source code
COPY packages/ ./packages/
COPY apps/scheduler/ ./apps/scheduler/

# Generate Prisma client via workspace script
RUN npm run db:generate

# === Stage 2: Runtime ===
FROM node:20-alpine AS runtime

WORKDIR /app

# Copy built artifacts dari builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/scheduler ./apps/scheduler
COPY --from=builder /app/package.json ./package.json

WORKDIR /app/apps/scheduler

CMD ["node", "src/index.js"]
