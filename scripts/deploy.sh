#!/bin/bash
# ==========================================
# SAVIA — Deploy Script untuk VPS
# ==========================================
# Struktur di VPS:
#   /savira/
#   ├── docker-compose.yml
#   ├── .env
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

DEPLOY_DIR="/savira"
TAG=${1:-latest}

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   🚀 SAVIA Deploy — Tag: $TAG"
echo "╚══════════════════════════════════════╝"
echo ""

cd "$DEPLOY_DIR"

# Check .env exists
if [ ! -f ".env" ]; then
  echo "❌ .env file not found di $DEPLOY_DIR/.env"
  echo "   Buat dulu dari template: cp .env.production .env"
  exit 1
fi

# Update IMAGE_TAG di .env
sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$TAG/" .env
echo "📌 IMAGE_TAG set to: $TAG"

# 1. Pull latest images
echo ""
echo "📦 Pulling images..."
docker compose pull wa-gateway api-core scheduler

# 2. Run migration
echo ""
echo "🗄️ Running database migration..."
docker compose run --rm migrate

# 3. Restart services (zero-downtime: recreate satu per satu)
echo ""
echo "🔄 Restarting services..."
docker compose up -d --remove-orphans

# 4. Cleanup old images
echo ""
echo "🧹 Cleaning up old images..."
docker image prune -f

# 5. Show status
echo ""
echo "✅ Deploy complete!"
echo ""
docker compose ps
