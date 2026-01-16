#!/bin/bash
# Kafka Management UI - Setup Script
# Sets up all dependencies for running without Docker

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║         Kafka Management UI - Setup Script                     ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

print_status() { echo -e "${GREEN}✓${NC} $1"; }
print_warning() { echo -e "${YELLOW}⚠${NC} $1"; }
print_error() { echo -e "${RED}✗${NC} $1"; }
print_info() { echo -e "${CYAN}→${NC} $1"; }

# Check Python
check_python() {
    echo ""
    print_info "Checking Python installation..."
    
    if command -v python3 &> /dev/null; then
        PYTHON_VERSION=$(python3 --version 2>&1 | cut -d' ' -f2)
        PYTHON_MAJOR=$(echo $PYTHON_VERSION | cut -d'.' -f1)
        PYTHON_MINOR=$(echo $PYTHON_VERSION | cut -d'.' -f2)
        
        if [ "$PYTHON_MAJOR" -ge 3 ] && [ "$PYTHON_MINOR" -ge 11 ]; then
            print_status "Python $PYTHON_VERSION found"
            return 0
        else
            print_warning "Python $PYTHON_VERSION found, but 3.11+ recommended"
            return 0
        fi
    else
        print_error "Python 3 not found. Please install Python 3.11+"
        return 1
    fi
}

# Check Node.js
check_node() {
    echo ""
    print_info "Checking Node.js installation..."
    
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version | cut -c 2-)
        NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1)
        
        if [ "$NODE_MAJOR" -ge 18 ]; then
            print_status "Node.js $NODE_VERSION found"
            return 0
        else
            print_warning "Node.js $NODE_VERSION found, but 18+ recommended"
            return 0
        fi
    else
        print_error "Node.js not found. Please install Node.js 18+"
        return 1
    fi
}

# Setup Python virtual environment
setup_python_venv() {
    echo ""
    print_info "Setting up Python virtual environment..."
    
    VENV_PATH="$PROJECT_DIR/backend/venv"
    
    if [ -d "$VENV_PATH" ]; then
        print_warning "Virtual environment already exists"
        read -p "Recreate it? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            rm -rf "$VENV_PATH"
        else
            print_status "Using existing virtual environment"
            return 0
        fi
    fi
    
    python3 -m venv "$VENV_PATH"
    print_status "Created virtual environment at $VENV_PATH"
    
    # Activate and install dependencies
    source "$VENV_PATH/bin/activate"
    pip install --upgrade pip
    pip install -r "$PROJECT_DIR/backend/requirements.txt"
    print_status "Installed Python dependencies"
}

# Setup Node.js dependencies
setup_node_deps() {
    echo ""
    print_info "Setting up Node.js dependencies for frontend..."
    
    cd "$PROJECT_DIR/frontend"
    
    if [ -d "node_modules" ]; then
        print_warning "node_modules already exists"
        read -p "Reinstall? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            rm -rf node_modules
            npm install
        else
            print_status "Using existing node_modules"
        fi
    else
        npm install
    fi
    
    print_status "Installed Node.js dependencies"
    cd "$PROJECT_DIR"
}

# Create .env file
setup_env() {
    echo ""
    print_info "Setting up environment configuration..."
    
    ENV_FILE="$PROJECT_DIR/.env"
    
    if [ ! -f "$ENV_FILE" ]; then
        cat > "$ENV_FILE" << 'EOF'
# Kafka Management UI Configuration

# Kafka broker connection (comma-separated for multiple brokers)
KAFKA_BROKERS=localhost:9092

# Kafka client ID
KAFKA_CLIENT_ID=kafka-management-ui

# Backend port
BACKEND_PORT=8888

# Frontend port
FRONTEND_PORT=3333
EOF
        print_status "Created .env file"
    else
        print_warning ".env file already exists, skipping"
    fi
}

# Check Kafka
check_kafka() {
    echo ""
    print_info "Checking Kafka installation..."
    
    # Check if Kafka is accessible
    if nc -z localhost 9092 2>/dev/null; then
        print_status "Kafka is running on localhost:9092"
        return 0
    fi
    
    # Check Homebrew Kafka (macOS)
    if [[ "$OSTYPE" == "darwin"* ]] && command -v brew &> /dev/null && brew list kafka &> /dev/null 2>&1; then
        print_status "Kafka installed via Homebrew (not running)"
        return 0
    fi
    
    # Check local installation
    if [ -d "$PROJECT_DIR/kafka" ] && [ -f "$PROJECT_DIR/kafka/bin/kafka-server-start.sh" ]; then
        print_status "Kafka installed locally (not running)"
        return 0
    fi
    
    print_warning "Kafka not found"
    return 1
}

# Offer Kafka installation
offer_kafka_install() {
    echo ""
    echo -e "${YELLOW}Kafka is not installed.${NC}"
    echo ""
    echo "Options:"
    echo "  1) Install Kafka locally (recommended)"
    echo "  2) Use Docker for Kafka only"
    echo "  3) Skip (I have external Kafka)"
    echo ""
    read -p "Select [1/2/3]: " -n 1 -r
    echo
    
    case $REPLY in
        1)
            "$SCRIPT_DIR/install-kafka.sh"
            ;;
        2)
            print_info "You can start Kafka with Docker using:"
            echo "    ./scripts/start-kafka-only.sh"
            ;;
        3)
            print_info "Make sure to configure KAFKA_BROKERS in .env"
            ;;
    esac
}

# Main setup
main() {
    check_python || exit 1
    check_node || exit 1
    setup_python_venv
    setup_node_deps
    setup_env
    
    # Check/offer Kafka installation
    if ! check_kafka; then
        offer_kafka_install
    fi
    
    echo ""
    echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║${NC}                     ${BOLD}Setup Complete!${NC}                            ${GREEN}║${NC}"
    echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    print_status "All dependencies installed successfully!"
    echo ""
    echo -e "${BOLD}To start the application:${NC}"
    echo ""
    echo -e "  ${BOLD}Option 1: Full Docker Stack${NC}"
    echo -e "    ${CYAN}./scripts/start-docker.sh${NC}"
    echo ""
    echo -e "  ${BOLD}Option 2: Local Kafka + Local App${NC}"
    echo -e "    ${CYAN}./scripts/kafka-start.sh${NC}      # Start Kafka"
    echo -e "    ${CYAN}./scripts/start-local.sh${NC}      # Start UI"
    echo ""
    echo -e "  ${BOLD}Option 3: Docker Kafka + Local App${NC}"
    echo -e "    ${CYAN}./scripts/start-kafka-only.sh${NC} # Start Kafka in Docker"
    echo -e "    ${CYAN}./scripts/start-local.sh${NC}      # Start UI"
    echo ""
}

main "$@"

