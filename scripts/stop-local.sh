#!/bin/bash
# Kafka Management UI - Stop Local Processes

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo -e "${YELLOW}Stopping Kafka Management UI...${NC}"
echo ""

# Stop Backend
if [ -f "$PROJECT_DIR/.backend.pid" ]; then
    BACKEND_PID=$(cat "$PROJECT_DIR/.backend.pid")
    if kill -0 $BACKEND_PID 2>/dev/null; then
        kill $BACKEND_PID
        echo -e "${GREEN}✓${NC} Backend stopped (PID: $BACKEND_PID)"
    fi
    rm -f "$PROJECT_DIR/.backend.pid"
fi

# Stop Frontend
if [ -f "$PROJECT_DIR/.frontend.pid" ]; then
    FRONTEND_PID=$(cat "$PROJECT_DIR/.frontend.pid")
    if kill -0 $FRONTEND_PID 2>/dev/null; then
        kill $FRONTEND_PID
        echo -e "${GREEN}✓${NC} Frontend stopped (PID: $FRONTEND_PID)"
    fi
    rm -f "$PROJECT_DIR/.frontend.pid"
fi

# Kill any remaining processes on the ports
BACKEND_PORT="${BACKEND_PORT:-8888}"
FRONTEND_PORT="${FRONTEND_PORT:-3333}"

for port in $BACKEND_PORT $FRONTEND_PORT; do
    PID=$(lsof -t -i:$port 2>/dev/null)
    if [ -n "$PID" ]; then
        kill $PID 2>/dev/null
        echo -e "${GREEN}✓${NC} Killed process on port $port"
    fi
done

echo ""
echo -e "${GREEN}All services stopped.${NC}"
echo ""

