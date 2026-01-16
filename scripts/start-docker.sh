#!/bin/bash
# Kafka Management UI - Docker Start Script
# Starts the complete stack with Docker Compose

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║${NC}         ${BOLD}Kafka Management UI - Docker Mode${NC}                     ${CYAN}║${NC}"
echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}✗${NC} Docker is not installed"
    exit 1
fi

if ! docker info &> /dev/null; then
    echo -e "${RED}✗${NC} Docker daemon is not running"
    exit 1
fi

echo -e "${GREEN}✓${NC} Docker is available"

# Check Docker Compose
if docker compose version &> /dev/null; then
    COMPOSE_CMD="docker compose"
elif command -v docker-compose &> /dev/null; then
    COMPOSE_CMD="docker-compose"
else
    echo -e "${RED}✗${NC} Docker Compose is not available"
    exit 1
fi

echo -e "${GREEN}✓${NC} Docker Compose is available"
echo ""

cd "$PROJECT_DIR"

# Build and start
echo -e "${CYAN}→${NC} Building and starting services..."
echo ""

$COMPOSE_CMD up --build -d

echo ""
echo -e "${CYAN}→${NC} Waiting for services to be ready..."

# Wait for services
MAX_WAIT=120
WAITED=0

while [ $WAITED -lt $MAX_WAIT ]; do
    # Check if all containers are healthy/running
    BACKEND_STATUS=$(docker inspect --format='{{.State.Health.Status}}' kafka-backend 2>/dev/null || echo "not_found")
    KAFKA_STATUS=$(docker inspect --format='{{.State.Health.Status}}' kafka-broker 2>/dev/null || echo "not_found")
    
    if [ "$BACKEND_STATUS" = "healthy" ] && [ "$KAFKA_STATUS" = "healthy" ]; then
        break
    fi
    
    sleep 2
    WAITED=$((WAITED + 2))
    echo -ne "\r  Waiting... ${WAITED}s (Kafka: $KAFKA_STATUS, Backend: $BACKEND_STATUS)     "
done

echo ""
echo ""

if [ $WAITED -ge $MAX_WAIT ]; then
    echo -e "${YELLOW}⚠${NC} Services may still be starting. Check logs with: docker compose logs -f"
else
    echo -e "${GREEN}✓${NC} All services are ready!"
fi

# Summary
echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║${NC}                   ${BOLD}Application Started!${NC}                         ${GREEN}║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${BOLD}Frontend UI:${NC}     ${CYAN}http://localhost:3333${NC}"
echo -e "  ${BOLD}Backend API:${NC}     ${CYAN}http://localhost:8888${NC}"
echo -e "  ${BOLD}Kafka Broker:${NC}    ${YELLOW}localhost:9092${NC}"
echo -e "  ${BOLD}Zookeeper:${NC}       ${YELLOW}localhost:2181${NC}"
echo ""
echo -e "  ${BOLD}View logs:${NC}       ${CYAN}docker compose logs -f${NC}"
echo -e "  ${BOLD}Stop:${NC}            ${CYAN}docker compose down${NC}"
echo -e "  ${BOLD}Stop + cleanup:${NC}  ${CYAN}docker compose down -v${NC}"
echo ""

