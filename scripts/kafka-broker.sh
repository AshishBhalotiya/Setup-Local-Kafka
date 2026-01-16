#!/bin/bash
# ============================================================
# Kafka Broker Manager
# Install, start, and stop Apache Kafka locally
# ============================================================
#
# Usage:
#   ./kafka-broker.sh              # Interactive menu
#   ./kafka-broker.sh status       # Show status
#   ./kafka-broker.sh start        # Start Kafka (Docker)
#   ./kafka-broker.sh stop         # Stop Kafka (Docker)
#   ./kafka-broker.sh start-brew   # Start Kafka (Homebrew)
#   ./kafka-broker.sh stop-brew    # Stop Kafka (Homebrew)
#   ./kafka-broker.sh install      # Install Kafka (Homebrew)
#
# ============================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
BOLD='\033[1m'
NC='\033[0m'

# ============================================================
# Status Checks
# ============================================================

check_kafka_running() {
    lsof -i :9092 -P -n &>/dev/null
}

check_zookeeper_running() {
    lsof -i :2181 -P -n &>/dev/null
}

check_docker() {
    command -v docker &>/dev/null && docker info &>/dev/null
}

check_homebrew() {
    command -v brew &>/dev/null
}

check_homebrew_kafka() {
    brew list kafka &>/dev/null 2>&1
}

check_homebrew_zookeeper() {
    brew list zookeeper &>/dev/null 2>&1
}

check_docker_kafka() {
    docker ps --filter "name=kafka" --format "{{.Names}}" 2>/dev/null | grep -q kafka
}

# ============================================================
# Docker Management
# ============================================================

start_kafka_docker() {
    echo ""
    echo -e "${CYAN}🐳 Starting Kafka via Docker...${NC}"
    echo ""
    
    if ! check_docker; then
        echo -e "${RED}❌ Docker not found or not running${NC}"
        return 1
    fi
    
    cd "$PROJECT_DIR"
    docker compose up -d zookeeper kafka
    
    echo -e "${CYAN}⏳ Waiting for Kafka to be ready...${NC}"
    
    for i in {1..45}; do
        sleep 2
        if check_kafka_running; then
            echo ""
            echo -e "${GREEN}✅ Kafka is ready!${NC}"
            echo -e "  📨 Broker:    ${CYAN}localhost:9092${NC}"
            echo -e "  🦓 Zookeeper: ${CYAN}localhost:2181${NC}"
            return 0
        fi
        echo -ne "\r  Waiting... $((i*2))s"
    done
    
    echo ""
    echo -e "${YELLOW}⚠️ Kafka may still be starting${NC}"
    echo "  Check: docker compose logs kafka"
}

stop_kafka_docker() {
    echo ""
    echo -e "${RED}🐳 Stopping Kafka Docker containers...${NC}"
    echo ""
    
    cd "$PROJECT_DIR"
    docker compose stop kafka zookeeper
    
    echo -e "${GREEN}✅ Kafka containers stopped${NC}"
}

remove_kafka_docker() {
    echo ""
    echo -e "${RED}🐳 Removing Kafka Docker containers...${NC}"
    echo ""
    
    read -p "This will delete all Kafka data. Continue? (y/n): " -n 1 -r
    echo
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${YELLOW}Cancelled${NC}"
        return 0
    fi
    
    cd "$PROJECT_DIR"
    docker compose down -v
    
    echo -e "${GREEN}✅ Kafka containers and data removed${NC}"
}

# ============================================================
# Homebrew Management
# ============================================================

install_kafka_homebrew() {
    echo ""
    echo -e "${CYAN}🍺 Installing Kafka via Homebrew...${NC}"
    echo ""
    
    if ! check_homebrew; then
        echo -e "${RED}❌ Homebrew not found${NC}"
        echo -e "${YELLOW}Install: https://brew.sh${NC}"
        return 1
    fi
    
    if check_homebrew_kafka; then
        echo -e "${GREEN}✅ Kafka is already installed${NC}"
        return 0
    fi
    
    echo -e "${CYAN}This may take a few minutes...${NC}"
    brew install kafka
    
    echo ""
    echo -e "${GREEN}✅ Kafka installed successfully!${NC}"
}

start_kafka_homebrew() {
    echo ""
    echo -e "${CYAN}🍺 Starting Kafka via Homebrew...${NC}"
    echo ""
    
    if ! check_homebrew_kafka; then
        echo -e "${RED}❌ Kafka is not installed${NC}"
        echo -e "${YELLOW}Run: brew install kafka${NC}"
        return 1
    fi
    
    # Start Zookeeper if installed
    if check_homebrew_zookeeper; then
        echo -e "${CYAN}Starting Zookeeper...${NC}"
        brew services start zookeeper
        sleep 2
    fi
    
    echo -e "${CYAN}Starting Kafka...${NC}"
    brew services start kafka
    
    echo -e "${CYAN}Waiting for Kafka...${NC}"
    for i in {1..15}; do
        sleep 1
        if check_kafka_running; then
            echo ""
            echo -e "${GREEN}✅ Kafka is running!${NC}"
            echo -e "  📨 Broker: ${CYAN}localhost:9092${NC}"
            return 0
        fi
    done
    
    echo ""
    echo -e "${YELLOW}⚠️ Kafka may still be starting...${NC}"
    echo "  Check: brew services list"
}

stop_kafka_homebrew() {
    echo ""
    echo -e "${RED}🍺 Stopping Kafka via Homebrew...${NC}"
    echo ""
    
    local stopped=false
    
    if check_homebrew_kafka; then
        brew services stop kafka && stopped=true
        echo -e "${GREEN}✅ Kafka stopped${NC}"
    fi
    
    if check_homebrew_zookeeper; then
        brew services stop zookeeper && stopped=true
        echo -e "${GREEN}✅ Zookeeper stopped${NC}"
    fi
    
    if ! $stopped; then
        echo -e "${YELLOW}⚠️ Nothing running via Homebrew${NC}"
    fi
}

# ============================================================
# Status
# ============================================================

show_status() {
    echo ""
    echo -e "${CYAN}📊 Kafka Broker Status${NC}"
    echo ""
    
    # Kafka
    echo -e "  ${BOLD}Kafka Broker (port 9092):${NC}"
    if check_kafka_running; then
        echo -e "    Status: ${GREEN}● Running${NC}"
    else
        echo -e "    Status: ${RED}○ Not running${NC}"
    fi
    
    # Zookeeper
    echo -e ""
    echo -e "  ${BOLD}Zookeeper (port 2181):${NC}"
    if check_zookeeper_running; then
        echo -e "    Status: ${GREEN}● Running${NC}"
    else
        echo -e "    Status: ${RED}○ Not running${NC}"
    fi
    
    # Homebrew
    echo ""
    echo -e "  ${BOLD}Homebrew:${NC}"
    if check_homebrew; then
        if check_homebrew_kafka; then
            echo -e "    Kafka: ✓ Installed"
        else
            echo -e "    Kafka: ✗ Not installed"
        fi
    else
        echo -e "    ${YELLOW}Not available${NC}"
    fi
    
    # Docker
    echo ""
    echo -e "  ${BOLD}Docker:${NC}"
    if check_docker; then
        docker ps -a --filter "name=kafka" --filter "name=zookeeper" \
            --format "    {{.Names}}: {{.Status}}" 2>/dev/null || echo "    No containers"
    else
        echo -e "    ${YELLOW}Not available${NC}"
    fi
    
    echo ""
}

# ============================================================
# Interactive Menu
# ============================================================

show_menu() {
    echo ""
    echo -e "${MAGENTA}═══════════════════════════════════════════════════════${NC}"
    echo -e "${CYAN}${BOLD}  📨 Kafka Broker Manager${NC}"
    echo -e "${MAGENTA}═══════════════════════════════════════════════════════${NC}"
    echo ""
    
    # Quick status
    local kafka_status="${RED}○${NC}"
    local zk_status="${RED}○${NC}"
    check_kafka_running && kafka_status="${GREEN}●${NC}"
    check_zookeeper_running && zk_status="${GREEN}●${NC}"
    
    echo -e "  Kafka: $kafka_status  Zookeeper: $zk_status"
    echo ""
    
    echo -e "  ${BOLD}── Docker (Recommended) ──${NC}"
    echo "  1  🐳 Start Kafka"
    echo "  2  🐳 Stop Kafka"
    echo "  3  🗑️  Remove containers + data"
    
    echo ""
    echo -e "  ${BOLD}── Homebrew (macOS) ──${NC}"
    echo "  4  🍺 Install Kafka"
    echo "  5  🍺 Start Kafka"
    echo "  6  🍺 Stop Kafka"
    
    echo ""
    echo -e "  ${BOLD}── Info ──${NC}"
    echo "  7  📊 Show status"
    
    echo ""
    echo "  ↩  Press Enter to exit"
    echo ""
    
    read -p "$(echo -e ${CYAN}👉 Choice: ${NC})" choice
    
    case $choice in
        1) start_kafka_docker ;;
        2) stop_kafka_docker ;;
        3) remove_kafka_docker ;;
        4) install_kafka_homebrew ;;
        5) start_kafka_homebrew ;;
        6) stop_kafka_homebrew ;;
        7) show_status ;;
        "") echo -e "${YELLOW}👋 Bye${NC}" ;;
        *) echo -e "${RED}❌ Invalid choice${NC}" ;;
    esac
}

# ============================================================
# Main
# ============================================================

main() {
    case "${1:-}" in
        status)
            show_status
            ;;
        start)
            start_kafka_docker
            ;;
        stop)
            stop_kafka_docker
            ;;
        start-brew)
            start_kafka_homebrew
            ;;
        stop-brew)
            stop_kafka_homebrew
            ;;
        install)
            install_kafka_homebrew
            ;;
        remove)
            remove_kafka_docker
            ;;
        help|--help|-h)
            echo "Usage: $0 [command]"
            echo ""
            echo "Commands:"
            echo "  status      Show Kafka broker status"
            echo "  start       Start Kafka via Docker"
            echo "  stop        Stop Kafka via Docker"
            echo "  remove      Remove Docker containers and data"
            echo "  start-brew  Start Kafka via Homebrew"
            echo "  stop-brew   Stop Kafka via Homebrew"
            echo "  install     Install Kafka via Homebrew"
            echo ""
            echo "Run without arguments for interactive menu."
            ;;
        "")
            show_menu
            ;;
        *)
            echo -e "${RED}Unknown command: $1${NC}"
            echo "Run '$0 help' for usage."
            exit 1
            ;;
    esac
}

main "$@"

