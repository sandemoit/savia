# ==========================================
# SAVIA API Core — Dockerfile (Prisma 6)
# ==========================================
FROM node:20-alpine AS base

WORKDIR /app

# Copy root workspace config
COPY package.json package-lock.json ./

# Copy packages
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/queue/package.json ./packages/queue/
COPY packages/database/package.json ./packages/database/
COPY packages/prompt-engine/package.json ./packages/prompt-engine/
COPY packages/ai-provider/package.json ./packages/ai-provider/

# Copy app
COPY apps/api-core/package.json ./apps/api-core/

# Install dependencies
RUN npm ci --workspace=apps/api-core \
    --workspace=packages/shared-types \
    --workspace=packages/queue \
    --workspace=packages/database \
    --workspace=packages/prompt-engine \
    --workspace=packages/ai-provider \
    --include-workspace-root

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
