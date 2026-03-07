# ==========================================
# SAVIA Scheduler — Dockerfile (Prisma 7)
# ==========================================
FROM node:20-alpine AS base

WORKDIR /app

# Copy root workspace config
COPY package.json package-lock.json ./

# Copy packages
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/queue/package.json ./packages/queue/
COPY packages/database/package.json ./packages/database/

# Copy app
COPY apps/scheduler/package.json ./apps/scheduler/

# Install dependencies
RUN npm ci --workspace=apps/scheduler \
    --workspace=packages/shared-types \
    --workspace=packages/queue \
    --workspace=packages/database \
    --include-workspace-root

# Copy source code
COPY packages/shared-types/ ./packages/shared-types/
COPY packages/queue/ ./packages/queue/
COPY packages/database/ ./packages/database/
COPY apps/scheduler/ ./apps/scheduler/

# Generate Prisma client
RUN cd packages/database && DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" npx prisma generate

WORKDIR /app/apps/scheduler

CMD ["node", "src/index.js"]
