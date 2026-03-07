#!/bin/bash
# ==========================================
# SAVIA — Deploy Script untuk VPS
# ==========================================
# Struktur di VPS:
#   /savira/
#   ├── docker-compose.yml
#   ├── .env
#   ├── deploy.sh (file ini)
#   └── nginx/
#       └── nginx.conf
#
# Usage:
#   cd /savira
#   ./deploy.sh [tag]
#
# Default tag: latest
# ==========================================

set -e

TAG=${1:-latest}

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   🚀 SAVIA Deploy — Tag: $TAG"
echo "╚══════════════════════════════════════╝"
echo ""

# Pastikan .env ada
if [ ! -f ".env" ]; then
  echo "❌ File .env tidak ditemukan!"
  exit 1
fi

# Update IMAGE_TAG
sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$TAG/" .env
echo "📌 IMAGE_TAG: $TAG"

# 1. Pull images terbaru
echo ""
echo "📦 Pull images dari GHCR..."
docker compose pull wa-gateway api-core scheduler admin-dashboard

# 2. Start infra
echo ""
echo "🗄️ Start Postgres & Redis..."
docker compose up -d postgres redis
echo "⏳ Tunggu Postgres ready..."
sleep 10

# 3. Migrate database
echo ""
echo "📊 Jalankan migration..."
docker compose run --rm migrate

# 4. Seed data (opsional, uncomment kalau pertama kali)
# echo ""
# echo "🌱 Seed data keluarga..."
# docker compose run --rm seed

# 5. Start semua service
echo ""
echo "🔄 Start semua service..."
docker compose up -d

# 6. Cleanup
echo ""
echo "🧹 Bersihkan image lama..."
docker image prune -f

# 7. Status
echo ""
echo "✅ Deploy selesai!"
echo ""
docker compose ps
echo ""
echo "📱 Lihat log WA: docker compose logs -f wa-gateway"
echo "🧠 Lihat log AI: docker compose logs -f api-core"
