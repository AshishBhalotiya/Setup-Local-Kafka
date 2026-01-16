#!/bin/bash
# Start only Kafka and Zookeeper (for local development)

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo -e "${CYAN}Starting Kafka and Zookeeper...${NC}"
echo ""

cd "$PROJECT_DIR"

# Start only kafka and zookeeper services
docker compose up -d zookeeper kafka

echo ""
echo -e "${CYAN}→${NC} Waiting for Kafka to be ready..."

MAX_WAIT=90
WAITED=0

while [ $WAITED -lt $MAX_WAIT ]; do
    KAFKA_STATUS=$(docker inspect --format='{{.State.Health.Status}}' kafka-broker 2>/dev/null || echo "not_found")
    
    if [ "$KAFKA_STATUS" = "healthy" ]; then
        break
    fi
    
    sleep 2
    WAITED=$((WAITED + 2))
    echo -ne "\r  Waiting... ${WAITED}s (Status: $KAFKA_STATUS)     "
done

echo ""
echo ""

if [ "$KAFKA_STATUS" = "healthy" ]; then
    echo -e "${GREEN}✓${NC} Kafka is ready!"
    echo ""
    echo -e "  ${BOLD}Kafka Broker:${NC}  ${CYAN}localhost:9092${NC}"
    echo -e "  ${BOLD}Zookeeper:${NC}     ${CYAN}localhost:2181${NC}"
    echo ""
    echo -e "  Now you can run: ${CYAN}./scripts/start-local.sh${NC}"
else
    echo -e "Kafka may still be starting. Check with: docker compose logs kafka"
fi

echo ""

