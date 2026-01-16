#!/bin/bash
# Kafka Management UI - Local Start Script
# Starts backend and frontend without Docker

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Load environment variables
if [ -f "$PROJECT_DIR/.env" ]; then
    export $(grep -v '^#' "$PROJECT_DIR/.env" | xargs)
fi

# Default values
KAFKA_BROKERS="${KAFKA_BROKERS:-localhost:9092}"
BACKEND_PORT="${BACKEND_PORT:-8888}"
FRONTEND_PORT="${FRONTEND_PORT:-3333}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║${NC}         ${BOLD}Kafka Management UI - Local Mode${NC}                      ${CYAN}║${NC}"
echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if Kafka is accessible
echo -e "${CYAN}→${NC} Checking Kafka connectivity at ${YELLOW}$KAFKA_BROKERS${NC}..."

# Try to connect (simple check - may not work for all Kafka setups)
KAFKA_HOST=$(echo $KAFKA_BROKERS | cut -d':' -f1)
KAFKA_PORT=$(echo $KAFKA_BROKERS | cut -d':' -f2)

if nc -z "$KAFKA_HOST" "$KAFKA_PORT" 2>/dev/null; then
    echo -e "${GREEN}✓${NC} Kafka is accessible"
else
    echo -e "${YELLOW}⚠${NC} Cannot verify Kafka connection. Make sure Kafka is running."
    echo -e "   You can start Kafka using Docker with: ${CYAN}./scripts/start-kafka-only.sh${NC}"
fi

# Check if ports are available
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo -e "${YELLOW}⚠${NC} Port $1 is already in use"
        return 1
    fi
    return 0
}

echo ""
echo -e "${CYAN}→${NC} Checking ports..."

if ! check_port $BACKEND_PORT; then
    read -p "Kill process on port $BACKEND_PORT? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        kill $(lsof -t -i:$BACKEND_PORT) 2>/dev/null || true
    fi
fi

if ! check_port $FRONTEND_PORT; then
    read -p "Kill process on port $FRONTEND_PORT? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        kill $(lsof -t -i:$FRONTEND_PORT) 2>/dev/null || true
    fi
fi

# Start Backend
echo ""
echo -e "${CYAN}→${NC} Starting Backend API on port ${YELLOW}$BACKEND_PORT${NC}..."

cd "$PROJECT_DIR/backend"
source venv/bin/activate

export KAFKA_BROKERS
export PORT=$BACKEND_PORT

# Start backend in background
nohup python main.py > "$PROJECT_DIR/logs/backend.log" 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > "$PROJECT_DIR/.backend.pid"

sleep 2

if kill -0 $BACKEND_PID 2>/dev/null; then
    echo -e "${GREEN}✓${NC} Backend started (PID: $BACKEND_PID)"
else
    echo -e "${RED}✗${NC} Failed to start backend. Check logs/backend.log"
    exit 1
fi

# Start Frontend
echo ""
echo -e "${CYAN}→${NC} Starting Frontend on port ${YELLOW}$FRONTEND_PORT${NC}..."

cd "$PROJECT_DIR/frontend"

# Start frontend with vite dev server
VITE_API_URL="http://localhost:$BACKEND_PORT" \
nohup npm run dev -- --port $FRONTEND_PORT > "$PROJECT_DIR/logs/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > "$PROJECT_DIR/.frontend.pid"

sleep 3

if kill -0 $FRONTEND_PID 2>/dev/null; then
    echo -e "${GREEN}✓${NC} Frontend started (PID: $FRONTEND_PID)"
else
    echo -e "${RED}✗${NC} Failed to start frontend. Check logs/frontend.log"
    exit 1
fi

# Summary
echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║${NC}                   ${BOLD}Application Started!${NC}                         ${GREEN}║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${BOLD}Frontend UI:${NC}     ${CYAN}http://localhost:$FRONTEND_PORT${NC}"
echo -e "  ${BOLD}Backend API:${NC}     ${CYAN}http://localhost:$BACKEND_PORT${NC}"
echo -e "  ${BOLD}Kafka Brokers:${NC}   ${YELLOW}$KAFKA_BROKERS${NC}"
echo ""
echo -e "  ${BOLD}Logs:${NC}"
echo -e "    Backend:  ${CYAN}tail -f logs/backend.log${NC}"
echo -e "    Frontend: ${CYAN}tail -f logs/frontend.log${NC}"
echo ""
echo -e "  ${BOLD}Stop:${NC} ${CYAN}./scripts/stop-local.sh${NC}"
echo ""

