# ⚡ Kafka Management UI

A modern, full-stack Kafka management platform with a beautiful React frontend and Python FastAPI backend. Manage topics, produce/consume messages, monitor consumer groups, and track cluster health.

## ✨ Features

- **Dashboard Overview** - Real-time cluster metrics and statistics
- **Topic Management** - Create, delete, and inspect topics
- **Message Producer** - Send messages with optional keys and partition targeting
- **Real-time Consumer** - Live message consumption via SSE
- **Consumer Groups** - Monitor groups, members, and lag
- **Cluster Health** - Broker status and health visualization

## 🚀 Quick Start

### Option 1: Docker (Recommended)

Includes Kafka, Zookeeper, and the full application:

```bash
./scripts/start-docker.sh
```

Access the UI at **http://localhost:9451**

### Option 2: Local Development

```bash
# 1. Setup dependencies
./scripts/setup.sh

# 2a. Start Kafka via Docker (if needed)
./scripts/start-kafka-only.sh

# 3. Start the application
./scripts/start-local.sh
```

---

## 🍺 Install Kafka Locally (Without Docker)

### Automated Installation (Recommended)

Use the included script to automatically install Kafka:

```bash
./scripts/install-kafka.sh
```

This script will:
- Check/install Java if needed
- Download and configure Kafka
- Create convenience scripts for starting/stopping

After installation:
```bash
./scripts/kafka-start.sh   # Start Kafka
./scripts/kafka-stop.sh    # Stop Kafka
./scripts/kafka-status.sh  # Check status
```

### Manual Installation

#### macOS (Homebrew)

```bash
# Install Kafka (includes Zookeeper)
brew install kafka

# Start Zookeeper
brew services start zookeeper

# Start Kafka
brew services start kafka

# Or run manually:
zookeeper-server-start /opt/homebrew/etc/kafka/zookeeper.properties &
kafka-server-start /opt/homebrew/etc/kafka/server.properties &
```

### Linux (Ubuntu/Debian)

```bash
# Install Java (required)
sudo apt update
sudo apt install openjdk-11-jdk -y

# Download Kafka
wget https://downloads.apache.org/kafka/3.7.0/kafka_2.13-3.7.0.tgz
tar -xzf kafka_2.13-3.7.0.tgz
cd kafka_2.13-3.7.0

# Start Zookeeper
bin/zookeeper-server-start.sh config/zookeeper.properties &

# Start Kafka
bin/kafka-server-start.sh config/server.properties &
```

### Linux (RHEL/CentOS)

```bash
# Install Java
sudo yum install java-11-openjdk -y

# Download and extract Kafka (same as Ubuntu)
wget https://downloads.apache.org/kafka/3.7.0/kafka_2.13-3.7.0.tgz
tar -xzf kafka_2.13-3.7.0.tgz
cd kafka_2.13-3.7.0

# Start services
bin/zookeeper-server-start.sh config/zookeeper.properties &
bin/kafka-server-start.sh config/server.properties &
```

---

## 🔨 Kafka CLI Commands

### Topic Management

```bash
# List topics
kafka-topics --bootstrap-server localhost:9092 --list

# Create topic
kafka-topics --bootstrap-server localhost:9092 --create \
  --topic my-topic --partitions 3 --replication-factor 1

# Describe topic
kafka-topics --bootstrap-server localhost:9092 --describe --topic my-topic

# Delete topic
kafka-topics --bootstrap-server localhost:9092 --delete --topic my-topic
```

### Producer & Consumer

```bash
# Console producer (type messages, Ctrl+C to exit)
kafka-console-producer --bootstrap-server localhost:9092 --topic my-topic

# Console consumer (read from beginning)
kafka-console-consumer --bootstrap-server localhost:9092 --topic my-topic --from-beginning

# Consumer with group
kafka-console-consumer --bootstrap-server localhost:9092 --topic my-topic \
  --group my-group --from-beginning
```

### Consumer Groups

```bash
# List consumer groups
kafka-consumer-groups --bootstrap-server localhost:9092 --list

# Describe consumer group (shows lag)
kafka-consumer-groups --bootstrap-server localhost:9092 --describe --group my-group

# Reset offsets to earliest
kafka-consumer-groups --bootstrap-server localhost:9092 --group my-group \
  --topic my-topic --reset-offsets --to-earliest --execute
```

### Broker & Cluster

```bash
# Describe cluster
kafka-metadata --bootstrap-server localhost:9092 --describe --all

# Check broker API versions
kafka-broker-api-versions --bootstrap-server localhost:9092

# Get topic configs
kafka-configs --bootstrap-server localhost:9092 --describe \
  --entity-type topics --entity-name my-topic
```

---

## ⚙️ Kafka Configuration

### Key Broker Settings (`server.properties`)

```properties
# Broker ID (unique per broker)
broker.id=0

# Listeners
listeners=PLAINTEXT://localhost:9092
advertised.listeners=PLAINTEXT://localhost:9092

# Log directories
log.dirs=/tmp/kafka-logs

# Default partitions for new topics
num.partitions=3

# Replication
default.replication.factor=1
min.insync.replicas=1

# Log retention
log.retention.hours=168
log.retention.bytes=1073741824
log.segment.bytes=1073741824

# Zookeeper connection
zookeeper.connect=localhost:2181
```

### Zookeeper Settings (`zookeeper.properties`)

```properties
dataDir=/tmp/zookeeper
clientPort=2181
maxClientCnxns=0
admin.enableServer=false
```

## 📁 Project Structure

```
Setup-Local-Kafka/
├── backend/               # Python FastAPI backend
│   ├── main.py           # API endpoints
│   ├── requirements.txt  # Python dependencies
│   └── Dockerfile
│
├── frontend/             # React + Vite frontend
│   ├── src/components/   # React components
│   ├── package.json      # Node dependencies
│   └── Dockerfile
│
├── scripts/              # Management scripts
│   ├── kafka-broker.sh   # ⭐ Kafka broker manager (start/stop/install)
│   ├── setup.sh          # Initial setup (all deps)
│   ├── install-kafka.sh  # Install Kafka locally
│   ├── start-docker.sh   # Start full Docker stack
│   ├── start-local.sh    # Start UI locally
│   ├── stop-local.sh     # Stop local UI
│   └── start-kafka-only.sh # Docker Kafka only
│
├── kafka/                # Local Kafka install (after install-kafka.sh)
└── docker-compose.yml    # Full Docker stack
```

## 🔧 Configuration

Edit `.env` (created by setup.sh):

```env
KAFKA_BROKERS=localhost:9092
```

## 📋 Ports

| Service | Port | Notes |
|---------|------|-------|
| **Kafka UI Frontend** | **9451** | React + Vite frontend |
| **Kafka UI Backend** | **9450** | FastAPI backend |
| **Apache Kafka** | **9092** | Standard Kafka broker port |
| **Zookeeper** | **2181** | Kafka coordination service |
| Kafka JMX | 9999 | JMX monitoring (optional) |

> **Note:** The UI uses fixed ports (9450/9451) to avoid conflicts with common development ports.

## 🐳 Docker Commands

```bash
docker compose up -d        # Start
docker compose logs -f      # View logs
docker compose down         # Stop
docker compose down -v      # Stop + remove data
```

## 🛠️ Development

### Start Backend
```bash
cd backend
source ../venv/bin/activate
uvicorn main:app --reload --port 9450
```

### Start Frontend
```bash
cd frontend
npm run dev
# Runs on port 9451, proxies API to backend
```

### Using the Kafka Broker Manager
```bash
./scripts/kafka-broker.sh
# Interactive menu to start/stop Kafka via Docker or Homebrew
```

---

**Built with ❤️ for Apache Kafka**
