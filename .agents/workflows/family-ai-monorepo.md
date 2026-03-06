---
description: Setup monorepo Family AI — workspace structure, shared packages, infra Docker Compose
---

# Family AI — Monorepo Setup Workflow

## Prasyarat
- Node.js >= 20 LTS
- npm >= 9 (support workspaces)
- Docker & Docker Compose
- Git

---

## Step 1 — Inisialisasi Root Project

```bash
cd d:\SANDI\dev\ai-familly
npm init -y
git init
```

---

## Step 2 — Konfigurasi Workspace

Edit `package.json` root:

```json
{
  "name": "family-ai",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev:wa": "npm run dev --workspace=apps/wa-gateway",
    "dev:api": "npm run dev --workspace=apps/api-core",
    "dev:scheduler": "npm run dev --workspace=apps/scheduler",
    "dev:dashboard": "npm run dev --workspace=apps/admin-dashboard",
    "db:migrate": "npm run migrate --workspace=packages/database",
    "db:seed": "npm run seed --workspace=packages/database",
    "db:studio": "npm run studio --workspace=packages/database",
    "infra:up": "docker compose -f infra/compose/docker-compose.yml up -d",
    "infra:down": "docker compose -f infra/compose/docker-compose.yml down",
    "infra:logs": "docker compose -f infra/compose/docker-compose.yml logs -f"
  }
}
```

---

## Step 3 — Buat Folder Structure

```bash
# Apps (services yang running)
mkdir -p apps/wa-gateway/src
mkdir -p apps/api-core/src
mkdir -p apps/scheduler/src
mkdir -p apps/admin-dashboard

# Packages (shared libraries)
mkdir -p packages/database/prisma
mkdir -p packages/queue/src
mkdir -p packages/prompt-engine/src
mkdir -p packages/memory-engine/src
mkdir -p packages/ai-provider/src
mkdir -p packages/shared-types/src

# Infrastructure
mkdir -p infra/docker
mkdir -p infra/nginx
mkdir -p infra/compose

# Utility
mkdir -p scripts
mkdir -p docs
```

Hasil akhir:
```
ai-familly/
│
├── apps/
│   ├── wa-gateway/          # Baileys WA connector
│   │   └── src/
│   ├── api-core/            # Message processor + context engine
│   │   └── src/
│   ├── scheduler/           # Reminder & cron jobs
│   │   └── src/
│   └── admin-dashboard/     # Web UI untuk manage memory
│
├── packages/
│   ├── database/            # Prisma schema + migrations + client
│   │   └── prisma/
│   ├── queue/               # BullMQ queue abstraction
│   │   └── src/
│   ├── prompt-engine/       # System prompt templates + builders
│   │   └── src/
│   ├── memory-engine/       # Memory query & recall logic
│   │   └── src/
│   ├── ai-provider/         # LLM wrapper (Gemini, future: Llama)
│   │   └── src/
│   └── shared-types/        # Shared constants, types, utils
│       └── src/
│
├── infra/
│   ├── docker/              # Dockerfile per service
│   ├── nginx/               # Nginx config
│   └── compose/             # Docker Compose files
│
├── scripts/                 # Seed, backup, utilities
├── docs/                    # Architecture docs
├── .agents/workflows/       # Agent workflows (ini)
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Step 4 — Setup Setiap Package

### `packages/database/package.json`
```json
{
  "name": "@family-ai/database",
  "version": "1.0.0",
  "main": "index.js",
  "scripts": {
    "migrate": "prisma migrate dev",
    "seed": "prisma db seed",
    "studio": "prisma studio",
    "generate": "prisma generate"
  },
  "dependencies": {
    "prisma": "^6.0.0",
    "@prisma/client": "^6.0.0"
  },
  "prisma": {
    "seed": "node prisma/seed.js"
  }
}
```

### `packages/queue/package.json`
```json
{
  "name": "@family-ai/queue",
  "version": "1.0.0",
  "main": "src/index.js",
  "dependencies": {
    "bullmq": "^5.0.0",
    "ioredis": "^5.0.0"
  }
}
```

### `packages/prompt-engine/package.json`
```json
{
  "name": "@family-ai/prompt-engine",
  "version": "1.0.0",
  "main": "src/index.js",
  "dependencies": {
    "@family-ai/database": "*"
  }
}
```

### `packages/memory-engine/package.json`
```json
{
  "name": "@family-ai/memory-engine",
  "version": "1.0.0",
  "main": "src/index.js",
  "dependencies": {
    "@family-ai/database": "*"
  }
}
```

### `packages/ai-provider/package.json`
```json
{
  "name": "@family-ai/ai-provider",
  "version": "1.0.0",
  "main": "src/index.js",
  "dependencies": {
    "@google/generative-ai": "^0.21.0"
  }
}
```

### `packages/shared-types/package.json`
```json
{
  "name": "@family-ai/shared-types",
  "version": "1.0.0",
  "main": "src/index.js"
}
```

---

## Step 5 — Setup Setiap App

### `apps/wa-gateway/package.json`
```json
{
  "name": "@family-ai/wa-gateway",
  "version": "1.0.0",
  "main": "src/index.js",
  "scripts": {
    "dev": "nodemon src/index.js",
    "start": "node src/index.js"
  },
  "dependencies": {
    "@whiskeysockets/baileys": "^6.0.0",
    "@family-ai/queue": "*",
    "@family-ai/shared-types": "*",
    "pino": "^9.0.0",
    "dotenv": "^16.0.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.0"
  }
}
```

### `apps/api-core/package.json`
```json
{
  "name": "@family-ai/api-core",
  "version": "1.0.0",
  "main": "src/index.js",
  "scripts": {
    "dev": "nodemon src/index.js",
    "start": "node src/index.js"
  },
  "dependencies": {
    "express": "^4.21.0",
    "@family-ai/database": "*",
    "@family-ai/queue": "*",
    "@family-ai/prompt-engine": "*",
    "@family-ai/memory-engine": "*",
    "@family-ai/ai-provider": "*",
    "@family-ai/shared-types": "*",
    "dotenv": "^16.0.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.0"
  }
}
```

### `apps/scheduler/package.json`
```json
{
  "name": "@family-ai/scheduler",
  "version": "1.0.0",
  "main": "src/index.js",
  "scripts": {
    "dev": "nodemon src/index.js",
    "start": "node src/index.js"
  },
  "dependencies": {
    "node-cron": "^3.0.0",
    "@family-ai/database": "*",
    "@family-ai/queue": "*",
    "@family-ai/shared-types": "*",
    "dotenv": "^16.0.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.0"
  }
}
```

---

## Step 6 — Setup Infrastructure

### `infra/compose/docker-compose.yml`
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: family-ai-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: family_ai
      POSTGRES_USER: family
      POSTGRES_PASSWORD: ${DB_PASSWORD:-familyai_secret}
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U family -d family_ai"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: family-ai-redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  # wa-gateway, api-core, scheduler → tambah di production
  # Untuk development, jalankan apps langsung via npm run dev

  nginx:
    image: nginx:alpine
    container_name: family-ai-nginx
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      - ../nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    depends_on:
      - postgres
      - redis

volumes:
  pgdata:
  redisdata:
```

### `infra/compose/docker-compose.prod.yml`
```yaml
version: '3.8'

services:
  wa-gateway:
    build:
      context: ../../
      dockerfile: infra/docker/wa-gateway.Dockerfile
    container_name: family-ai-wa
    restart: unless-stopped
    depends_on:
      redis:
        condition: service_healthy
    volumes:
      - wa_auth:/app/auth_state
    env_file:
      - ../../.env

  api-core:
    build:
      context: ../../
      dockerfile: infra/docker/api-core.Dockerfile
    container_name: family-ai-api
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    env_file:
      - ../../.env

  scheduler:
    build:
      context: ../../
      dockerfile: infra/docker/scheduler.Dockerfile
    container_name: family-ai-scheduler
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    env_file:
      - ../../.env

volumes:
  wa_auth:
```

---

## Step 7 — Environment Variables

### `.env.example`
```env
# ========================
# Family AI Configuration
# ========================

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=family_ai
DB_USER=family
DB_PASSWORD=familyai_secret
DATABASE_URL="postgresql://family:familyai_secret@localhost:5432/family_ai?schema=public"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Bot Configuration
BOT_NAME=Asisten
AUTH_DIR=./auth_state

# Gemini API
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# App
NODE_ENV=development
LOG_LEVEL=info
PORT=3000
```

---

## Step 8 — Gitignore

### `.gitignore`
```gitignore
# Dependencies
node_modules/

# Environment
.env
.env.local
.env.production

# WA Auth (SENSITIF!)
auth_state/
**/auth_state/

# Database
*.sqlite

# Build
dist/
build/
.next/

# Logs
*.log
logs/

# OS
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/

# Docker volumes
pgdata/
redisdata/
```

---

## Step 9 — Install Dependencies

```bash
cd d:\SANDI\dev\ai-familly
npm install
```

NPM workspaces akan otomatis resolve semua dependencies antar packages.

---

## Verifikasi

- [ ] `npm install` dari root berhasil tanpa error
- [ ] Folder structure sesuai dengan blueprint
- [ ] `npm run infra:up` → Postgres & Redis running
- [ ] `npm run db:migrate` → tabel terbuat
- [ ] `npm run db:seed` → data keluarga masuk
- [ ] `npm run dev:wa` → WA gateway jalan (belum connect, tapi startup OK)
- [ ] Cross-package import bekerja (contoh: `@family-ai/queue` dari `@family-ai/wa-gateway`)

---

## Penjelasan Tiap App

| App | Bahasa | Tugas |
|---|---|---|
| `wa-gateway` | Node.js + Baileys | Login WA, listener pesan, kirim pesan |
| `api-core` | Node.js (Express/Fastify) | Process AI, context engine, routing, memory query |
| `scheduler` | Node.js + node-cron | Reminder rumah tangga, jadwal otomatis |
| `admin-dashboard` | Next.js / Vue.js | Edit memory, lihat logs, manage family traits |

## Penjelasan Tiap Package

| Package | Fungsi |
|---|---|
| `database` | Prisma schema, migrations, client export |
| `queue` | BullMQ queue abstraction (incoming, outgoing, scheduled) |
| `prompt-engine` | System prompt template + dynamic injection |
| `memory-engine` | Query memory, recall relevan, importance scoring |
| `ai-provider` | Wrapper Gemini API (future: multi-model) |
| `shared-types` | Constants, enums, utility functions |

---

## Tahap MVP Realistis

| Minggu | Target |
|---|---|
| **Minggu 1** | ✅ WA connect + mention trigger + Gemini reply basic |
| **Minggu 2** | ✅ Memory basic (family members + memories dari DB) |
| **Minggu 3** | ✅ Reminder rumah tangga + scheduler |
| **Minggu 4+** | 🔥 Mulai "terasa hidup" — context continuation, proactive |
