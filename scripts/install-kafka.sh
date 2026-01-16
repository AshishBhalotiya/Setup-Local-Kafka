#!/bin/bash
# Kafka Installation Script
# Installs Apache Kafka locally without Docker

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Kafka version
KAFKA_VERSION="3.7.0"
SCALA_VERSION="2.13"
KAFKA_DIR="$PROJECT_DIR/kafka"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✓${NC} $1"; }
print_warning() { echo -e "${YELLOW}⚠${NC} $1"; }
print_error() { echo -e "${RED}✗${NC} $1"; }
print_info() { echo -e "${CYAN}→${NC} $1"; }

echo ""
echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║${NC}            ${BOLD}Apache Kafka Installation Script${NC}                    ${CYAN}║${NC}"
echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Detect OS
detect_os() {
    if [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macos"
    elif [[ -f /etc/debian_version ]]; then
        OS="debian"
    elif [[ -f /etc/redhat-release ]]; then
        OS="redhat"
    else
        OS="linux"
    fi
    echo $OS
}

OS=$(detect_os)
print_info "Detected OS: $OS"

# Check Java
check_java() {
    echo ""
    print_info "Checking Java installation..."
    
    if command -v java &> /dev/null; then
        JAVA_VERSION=$(java -version 2>&1 | head -n 1 | cut -d'"' -f2)
        print_status "Java $JAVA_VERSION found"
        return 0
    else
        print_warning "Java not found"
        return 1
    fi
}

# Install Java
install_java() {
    echo ""
    print_info "Installing Java..."
    
    case $OS in
        macos)
            if command -v brew &> /dev/null; then
                brew install openjdk@11
                sudo ln -sfn $(brew --prefix)/opt/openjdk@11/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-11.jdk
                print_status "Java 11 installed via Homebrew"
            else
                print_error "Homebrew not found. Please install Java manually."
                echo "  Install Homebrew: /bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
                exit 1
            fi
            ;;
        debian)
            sudo apt update
            sudo apt install -y openjdk-11-jdk
            print_status "Java 11 installed"
            ;;
        redhat)
            sudo yum install -y java-11-openjdk java-11-openjdk-devel
            print_status "Java 11 installed"
            ;;
        *)
            print_error "Please install Java 11+ manually"
            exit 1
            ;;
    esac
}

# Install Kafka via Homebrew (macOS)
install_kafka_brew() {
    echo ""
    print_info "Installing Kafka via Homebrew..."
    
    brew install kafka
    print_status "Kafka installed via Homebrew"
    
    echo ""
    print_info "Homebrew Kafka paths:"
    echo "  Config: /opt/homebrew/etc/kafka/"
    echo "  Data: /opt/homebrew/var/lib/kafka-logs"
    
    # Create symlinks for easier access
    BREW_KAFKA_BIN=$(brew --prefix)/opt/kafka/bin
    
    echo ""
    echo -e "${BOLD}To start Kafka (Homebrew):${NC}"
    echo "  brew services start zookeeper"
    echo "  brew services start kafka"
    echo ""
    echo -e "${BOLD}Or manually:${NC}"
    echo "  zookeeper-server-start /opt/homebrew/etc/kafka/zookeeper.properties &"
    echo "  kafka-server-start /opt/homebrew/etc/kafka/server.properties &"
}

# Install Kafka manually (download binary)
install_kafka_binary() {
    echo ""
    print_info "Installing Kafka $KAFKA_VERSION..."
    
    KAFKA_ARCHIVE="kafka_${SCALA_VERSION}-${KAFKA_VERSION}.tgz"
    KAFKA_URL="https://downloads.apache.org/kafka/${KAFKA_VERSION}/${KAFKA_ARCHIVE}"
    
    # Check if already installed
    if [ -d "$KAFKA_DIR" ] && [ -f "$KAFKA_DIR/bin/kafka-server-start.sh" ]; then
        print_warning "Kafka already installed at $KAFKA_DIR"
        read -p "Reinstall? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            return 0
        fi
        rm -rf "$KAFKA_DIR"
    fi
    
    # Download
    print_info "Downloading Kafka..."
    cd "$PROJECT_DIR"
    
    if command -v curl &> /dev/null; then
        curl -L -o "$KAFKA_ARCHIVE" "$KAFKA_URL"
    elif command -v wget &> /dev/null; then
        wget -O "$KAFKA_ARCHIVE" "$KAFKA_URL"
    else
        print_error "Neither curl nor wget found. Please install one."
        exit 1
    fi
    
    # Extract
    print_info "Extracting..."
    tar -xzf "$KAFKA_ARCHIVE"
    mv "kafka_${SCALA_VERSION}-${KAFKA_VERSION}" "$KAFKA_DIR"
    rm "$KAFKA_ARCHIVE"
    
    print_status "Kafka installed at $KAFKA_DIR"
    
    # Create data directories
    mkdir -p "$KAFKA_DIR/data/zookeeper"
    mkdir -p "$KAFKA_DIR/data/kafka-logs"
    
    # Update configs
    print_info "Configuring Kafka..."
    
    # Update zookeeper.properties
    sed -i.bak "s|dataDir=.*|dataDir=$KAFKA_DIR/data/zookeeper|" "$KAFKA_DIR/config/zookeeper.properties"
    
    # Update server.properties
    sed -i.bak "s|log.dirs=.*|log.dirs=$KAFKA_DIR/data/kafka-logs|" "$KAFKA_DIR/config/server.properties"
    
    print_status "Configuration updated"
}

# Create wrapper scripts
create_wrapper_scripts() {
    echo ""
    print_info "Creating convenience scripts..."
    
    # Start Kafka script
    cat > "$SCRIPT_DIR/kafka-start.sh" << 'EOF'
#!/bin/bash
# Start Kafka and Zookeeper

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
KAFKA_DIR="$PROJECT_DIR/kafka"

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m'

# Check if using Homebrew Kafka (macOS)
if [[ "$OSTYPE" == "darwin"* ]] && command -v brew &> /dev/null && brew list kafka &> /dev/null; then
    echo -e "${CYAN}Starting Kafka via Homebrew...${NC}"
    brew services start zookeeper
    sleep 2
    brew services start kafka
    sleep 3
    echo -e "${GREEN}✓${NC} Kafka started (Homebrew)"
    echo ""
    echo "  Kafka: localhost:9092"
    echo "  Zookeeper: localhost:2181"
    exit 0
fi

# Use local installation
if [ ! -d "$KAFKA_DIR" ]; then
    echo "Kafka not found. Run ./scripts/install-kafka.sh first."
    exit 1
fi

echo -e "${CYAN}Starting Zookeeper...${NC}"
"$KAFKA_DIR/bin/zookeeper-server-start.sh" -daemon "$KAFKA_DIR/config/zookeeper.properties"
sleep 3

echo -e "${CYAN}Starting Kafka...${NC}"
"$KAFKA_DIR/bin/kafka-server-start.sh" -daemon "$KAFKA_DIR/config/server.properties"
sleep 3

# Verify
if "$KAFKA_DIR/bin/kafka-broker-api-versions.sh" --bootstrap-server localhost:9092 &> /dev/null; then
    echo -e "${GREEN}✓${NC} Kafka started successfully!"
    echo ""
    echo "  Kafka: localhost:9092"
    echo "  Zookeeper: localhost:2181"
else
    echo "Kafka may still be starting. Check logs:"
    echo "  $KAFKA_DIR/logs/"
fi
EOF

    # Stop Kafka script
    cat > "$SCRIPT_DIR/kafka-stop.sh" << 'EOF'
#!/bin/bash
# Stop Kafka and Zookeeper

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
KAFKA_DIR="$PROJECT_DIR/kafka"

GREEN='\033[0;32m'
NC='\033[0m'

# Check if using Homebrew (macOS)
if [[ "$OSTYPE" == "darwin"* ]] && command -v brew &> /dev/null && brew list kafka &> /dev/null; then
    echo "Stopping Kafka via Homebrew..."
    brew services stop kafka
    brew services stop zookeeper
    echo -e "${GREEN}✓${NC} Kafka stopped"
    exit 0
fi

# Use local installation
if [ -d "$KAFKA_DIR" ]; then
    echo "Stopping Kafka..."
    "$KAFKA_DIR/bin/kafka-server-stop.sh" 2>/dev/null || true
    sleep 2
    
    echo "Stopping Zookeeper..."
    "$KAFKA_DIR/bin/zookeeper-server-stop.sh" 2>/dev/null || true
    
    echo -e "${GREEN}✓${NC} Kafka stopped"
else
    # Fallback: kill by port
    echo "Stopping processes on Kafka ports..."
    lsof -ti:9092 | xargs kill -9 2>/dev/null || true
    lsof -ti:2181 | xargs kill -9 2>/dev/null || true
    echo -e "${GREEN}✓${NC} Done"
fi
EOF

    # Kafka status script
    cat > "$SCRIPT_DIR/kafka-status.sh" << 'EOF'
#!/bin/bash
# Check Kafka status

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo "Kafka Status"
echo "============"
echo ""

# Check Zookeeper
if nc -z localhost 2181 2>/dev/null; then
    echo -e "Zookeeper (2181): ${GREEN}Running${NC}"
else
    echo -e "Zookeeper (2181): ${RED}Stopped${NC}"
fi

# Check Kafka
if nc -z localhost 9092 2>/dev/null; then
    echo -e "Kafka (9092):     ${GREEN}Running${NC}"
else
    echo -e "Kafka (9092):     ${RED}Stopped${NC}"
fi

echo ""
EOF

    chmod +x "$SCRIPT_DIR/kafka-start.sh"
    chmod +x "$SCRIPT_DIR/kafka-stop.sh"
    chmod +x "$SCRIPT_DIR/kafka-status.sh"
    
    print_status "Created kafka-start.sh, kafka-stop.sh, kafka-status.sh"
}

# Main installation
main() {
    # Check/Install Java
    if ! check_java; then
        read -p "Install Java? (Y/n): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Nn]$ ]]; then
            install_java
        else
            print_error "Java is required for Kafka"
            exit 1
        fi
    fi
    
    # Install Kafka
    echo ""
    if [[ "$OS" == "macos" ]] && command -v brew &> /dev/null; then
        echo "Choose installation method:"
        echo "  1) Homebrew (recommended for macOS)"
        echo "  2) Binary download (manual)"
        read -p "Select [1/2]: " -n 1 -r
        echo
        
        if [[ $REPLY == "1" ]]; then
            install_kafka_brew
        else
            install_kafka_binary
            create_wrapper_scripts
        fi
    else
        install_kafka_binary
        create_wrapper_scripts
    fi
    
    echo ""
    echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║${NC}                ${BOLD}Kafka Installation Complete!${NC}                   ${GREEN}║${NC}"
    echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "  ${BOLD}Start Kafka:${NC}  ${CYAN}./scripts/kafka-start.sh${NC}"
    echo -e "  ${BOLD}Stop Kafka:${NC}   ${CYAN}./scripts/kafka-stop.sh${NC}"
    echo -e "  ${BOLD}Check Status:${NC} ${CYAN}./scripts/kafka-status.sh${NC}"
    echo ""
    echo -e "  ${BOLD}Then start the UI:${NC} ${CYAN}./scripts/start-local.sh${NC}"
    echo ""
}

main "$@"


