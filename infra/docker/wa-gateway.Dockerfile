# ==========================================
# SAVIA WA Gateway — Dockerfile
# ==========================================
FROM node:20-alpine AS base

WORKDIR /app

# Copy root workspace config
COPY package.json package-lock.json ./

# Copy packages yang dibutuhkan
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/queue/package.json ./packages/queue/

# Copy app
COPY apps/wa-gateway/package.json ./apps/wa-gateway/

# Install dependencies (workspace-aware)
RUN npm ci --workspace=apps/wa-gateway --workspace=packages/shared-types --workspace=packages/queue --include-workspace-root

# Copy source code
COPY packages/shared-types/ ./packages/shared-types/
COPY packages/queue/ ./packages/queue/
COPY apps/wa-gateway/ ./apps/wa-gateway/

# Volume untuk auth state (session WA)
VOLUME ["/app/auth_state"]

WORKDIR /app/apps/wa-gateway

CMD ["node", "src/index.js"]
