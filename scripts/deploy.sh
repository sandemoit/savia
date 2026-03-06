#!/bin/bash
# ==========================================
# SAVIA — Deploy Script untuk VPS
# ==========================================
# Usage:
#   chmod +x scripts/deploy.sh
#   ./scripts/deploy.sh [tag]
#
# Default tag: latest
# ==========================================

set -e

TAG=${1:-latest}
COMPOSE_FILE="infra/compose/docker-compose.prod.yml"

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   🚀 SAVIA Deploy — Tag: $TAG       "
echo "╚══════════════════════════════════════╝"
echo ""

# 1. Pull latest images
echo "📦 Pulling images..."
IMAGE_TAG=$TAG docker compose -f $COMPOSE_FILE pull wa-gateway api-core scheduler

# 2. Run migration
echo "🗄️ Running database migration..."
IMAGE_TAG=$TAG docker compose -f $COMPOSE_FILE run --rm migrate

# 3. Restart services
echo "🔄 Restarting services..."
IMAGE_TAG=$TAG docker compose -f $COMPOSE_FILE up -d wa-gateway api-core scheduler nginx

# 4. Show status
echo ""
echo "✅ Deploy complete!"
echo ""
docker compose -f $COMPOSE_FILE ps
