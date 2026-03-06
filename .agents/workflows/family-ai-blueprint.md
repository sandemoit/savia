---
description: Blueprint & workflow pengembangan Family AI Operating System untuk WhatsApp
---

# Family AI Operating System — Master Workflow

## Prasyarat
- Node.js >= 20 LTS
- Docker & Docker Compose
- PostgreSQL 16
- Redis 7
- Akun Google Cloud (untuk Gemini API Key)
- VPS dengan minimal 2GB RAM
- Akun WhatsApp untuk bot + grup test

---

## Workflow Tersedia

Setiap area sudah punya workflow detail sendiri. Jalankan sesuai urutan:

### 1. `/family-ai-monorepo` — Setup Monorepo
- Inisialisasi npm workspaces (apps/ + packages/)
- Folder structure lengkap
- Docker Compose (Postgres, Redis, Nginx)
- Environment variables & .gitignore

### 2. `/family-ai-database` — Database Setup
- Prisma schema (6 tabel: family_members, family_memories, conversation_threads, messages, reminders, ai_logs)
- Migration & seed data keluarga

### 3. `/family-ai-event-flow` — WA Gateway (Baileys)
- Baileys connection + auto-reconnect
- Message parser & normalizer
- BullMQ queue (incoming + outgoing)
- Sender anti-flood + typing indicator

### 4. `/family-ai-prompt-engine` — Prompt Template Engine
- System prompt base (karakter AI keluarga)
- Dynamic memory injection (dari DB)
- Context builder (percakapan terakhir)
- Speaker identification

### 5. LLM Service & API Core (belum ada workflow, implement langsung)
- Gemini 2.5 Flash integration di `packages/ai-provider/`
- Message processor di `apps/api-core/`

---

## Urutan Implementasi (Recommended)

```
Minggu 1: /family-ai-monorepo → /family-ai-database → /family-ai-event-flow
Minggu 2: /family-ai-prompt-engine → LLM service → Integration test
Minggu 3: Scheduler + Reminder
Minggu 4+: Dashboard, semantic search, proactive features
```

---

## Troubleshooting

### Bot tidak bisa connect
- Cek apakah auth_state ada dan valid
- Hapus auth_state → scan QR ulang
- Cek koneksi internet VPS

### Bot tidak reply
- Cek Redis queue → apakah pesan masuk
- Cek api-core logs → apakah trigger terdeteksi
- Cek llm-service / ai-provider → apakah Gemini API response OK

### Rate limit / bot di-block WA
- Turunkan send rate di sender queue
- Pastikan anti-flood aktif
- Jangan kirim lebih dari 1 pesan per 3 detik
