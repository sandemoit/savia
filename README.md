# SAVIA — Family AI Operating System

> Virtual Assistant Keluarga untuk WhatsApp Group

## Tech Stack
- **WA Connector**: Baileys (Node.js)
- **Queue**: Redis + BullMQ
- **Database**: PostgreSQL 16 + Prisma
- **LLM**: Google Gemini 2.5 Flash
- **Dashboard**: Next.js + shadcn (Phase 2)
- **Deployment**: Docker Compose

## Quick Start

### 1. Prasyarat
- Node.js >= 20
- Docker & Docker Compose

### 2. Setup
```bash
# Clone & install
npm install

# Copy environment
cp .env.example .env
# Edit .env → isi GEMINI_API_KEY dan DB_PASSWORD

# Start infra
npm run infra:up

# Migrate database
npm run db:migrate

# Seed data keluarga
npm run db:seed
```

### 3. Jalankan
```bash
# Terminal 1: WA Gateway
npm run dev:wa

# Terminal 2: API Core
npm run dev:api
```

### 4. Connect WhatsApp
- Scan QR code yang muncul di terminal
- Tag @SAVIA di grup keluarga
- SAVIA akan reply! ✨

## Project Structure
```
apps/
├── wa-gateway/         # Baileys WA connector
├── api-core/           # Message processor + AI
├── scheduler/          # Reminder (Phase 2)
└── admin-dashboard/    # Web UI (Phase 2)

packages/
├── database/           # Prisma schema
├── queue/              # BullMQ abstraction
├── prompt-engine/      # Dynamic prompt builder
├── ai-provider/        # Gemini wrapper
└── shared-types/       # Constants & utils
```

## Roadmap
- [x] Phase 1: SAVIA online — mention/reply → AI reply
- [ ] Phase 2: Scheduler, dashboard, episodic memory
- [ ] Phase 3: Proactive assistant, voice, vision
