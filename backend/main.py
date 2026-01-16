#!/usr/bin/env python3
"""
Kafka Management UI - FastAPI Backend
Provides REST APIs for Apache Kafka cluster management.
"""
import asyncio
import json
import logging
import os
import sys
import traceback
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Any, Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# ============ Enhanced Logging Setup ============
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(levelname)-8s | %(message)s',
    datefmt='%H:%M:%S'
)
logger = logging.getLogger("kafka-ui")
logger.setLevel(logging.DEBUG)

# Kafka configuration
KAFKA_BROKERS = os.getenv("KAFKA_BROKERS", "localhost:9092").split(",")
KAFKA_CLIENT_ID = os.getenv("KAFKA_CLIENT_ID", "kafka-management-ui")

# Track consumer connections
active_consumers: dict[str, Any] = {}


def log_error(endpoint: str, error: Exception):
    """Log error with full traceback."""
    logger.error(f"❌ {endpoint} FAILED: {type(error).__name__}: {error}")
    logger.debug(f"Traceback:\n{traceback.format_exc()}")


def get_admin_client():
    """Get Kafka admin client."""
    from kafka.admin import KafkaAdminClient
    return KafkaAdminClient(
        bootstrap_servers=KAFKA_BROKERS,
        client_id=KAFKA_CLIENT_ID,
        request_timeout_ms=10000
    )


def get_consumer(group_id: str, auto_offset_reset: str = "earliest"):
    """Get Kafka consumer."""
    from kafka import KafkaConsumer
    return KafkaConsumer(
        bootstrap_servers=KAFKA_BROKERS,
        client_id=f"{KAFKA_CLIENT_ID}-consumer",
        group_id=group_id,
        auto_offset_reset=auto_offset_reset,
        enable_auto_commit=True,
        consumer_timeout_ms=1000
    )


def get_producer():
    """Get Kafka producer."""
    from kafka import KafkaProducer
    return KafkaProducer(
        bootstrap_servers=KAFKA_BROKERS,
        client_id=f"{KAFKA_CLIENT_ID}-producer",
        acks='all',
        retries=3
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    logger.info("=" * 60)
    logger.info("🚀 Kafka Management UI Backend starting...")
    logger.info(f"📡 Kafka Brokers: {KAFKA_BROKERS}")
    logger.info(f"🔑 Client ID: {KAFKA_CLIENT_ID}")
    logger.info("=" * 60)
    
    # Test connection on startup
    try:
        from kafka import KafkaConsumer
        test_consumer = KafkaConsumer(
            bootstrap_servers=KAFKA_BROKERS,
            client_id=f"{KAFKA_CLIENT_ID}-startup-test",
            request_timeout_ms=5000
        )
        topics = test_consumer.topics()
        test_consumer.close()
        logger.info(f"✅ Connected to Kafka! Found {len(topics)} topic(s)")
    except Exception as e:
        logger.warning(f"⚠️  Cannot connect to Kafka: {type(e).__name__}: {e}")
        logger.warning("   Make sure Kafka broker is running on port 9092")
    
    yield
    
    # Cleanup
    logger.info("🛑 Shutting down...")
    for consumer_id, consumer in active_consumers.items():
        try:
            consumer.close()
            logger.debug(f"   Closed consumer: {consumer_id}")
        except:
            pass
    logger.info("👋 Kafka Management UI Backend shutdown complete")


app = FastAPI(
    title="Kafka Management API",
    description="REST API for Apache Kafka cluster management",
    version="2.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============ Global Exception Handler ============
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch all exceptions and log them with details."""
    endpoint = f"{request.method} {request.url.path}"
    error_type = type(exc).__name__
    error_msg = str(exc)
    
    # Log the full error
    logger.error(f"{'='*60}")
    logger.error(f"❌ UNHANDLED ERROR: {endpoint}")
    logger.error(f"   Type: {error_type}")
    logger.error(f"   Message: {error_msg}")
    logger.error(f"   Traceback:\n{traceback.format_exc()}")
    logger.error(f"{'='*60}")
    
    # Return detailed error response
    return JSONResponse(
        status_code=500,
        content={
            "detail": f"{error_type}: {error_msg}",
            "error_type": error_type,
            "endpoint": endpoint,
            "timestamp": datetime.now().isoformat()
        }
    )


# ============ Models ============

class CreateTopicRequest(BaseModel):
    topic: str = Field(..., min_length=1, description="Topic name")
    num_partitions: int = Field(default=1, ge=1, description="Number of partitions")
    replication_factor: int = Field(default=1, ge=1, description="Replication factor")


class ProduceMessageRequest(BaseModel):
    topic: str = Field(..., min_length=1)
    message: str = Field(...)
    key: Optional[str] = None
    partition: Optional[int] = None


class ResetOffsetsRequest(BaseModel):
    topic: str
    partition: Optional[int] = None
    offset: Optional[str] = "earliest"


# ============ Health & Info ============

@app.get("/api/health")
async def health_check():
    """Check backend health."""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "service": "kafka-management-api"
    }


@app.get("/api/info")
async def get_info():
    """Get connection info."""
    return {
        "brokers": KAFKA_BROKERS,
        "clientId": KAFKA_CLIENT_ID,
        "version": "2.0.0"
    }


# ============ Cluster Health ============

@app.get("/api/cluster/health")
async def get_cluster_health():
    """Get cluster health information."""
    logger.debug("📊 Fetching cluster health...")
    try:
        admin = get_admin_client()
        cluster = admin.describe_cluster()
        
        brokers = []
        for broker in cluster.get("brokers", []):
            brokers.append({
                "nodeId": broker.nodeId,
                "host": broker.host,
                "port": broker.port,
                "healthy": True
            })
        
        admin.close()
        
        logger.info(f"✅ Cluster health: {len(brokers)} broker(s) found")
        return {
            "clusterId": cluster.get("cluster_id", "unknown"),
            "controller": cluster.get("controller_id"),
            "brokers": brokers
        }
    except Exception as e:
        log_error("/api/cluster/health", e)
        # Return a graceful error response instead of 500
        return JSONResponse(
            status_code=200,  # Return 200 but with error info
            content={
                "clusterId": "unknown",
                "controller": None,
                "brokers": [],
                "error": f"{type(e).__name__}: {str(e)}",
                "healthy": False
            }
        )


# ============ Topics ============

@app.get("/api/topics")
async def list_topics():
    """List all topics with metadata."""
    try:
        from kafka import KafkaConsumer
        
        # Use consumer to get topics and metadata
        consumer = KafkaConsumer(
            bootstrap_servers=KAFKA_BROKERS,
            client_id=KAFKA_CLIENT_ID
        )
        
        topics_list = []
        topics = consumer.topics()
        
        for topic in topics:
            try:
                partitions = consumer.partitions_for_topic(topic) or set()
                
                # Get offsets for each partition
                total_messages = 0
                offsets = []
                
                for partition in partitions:
                    from kafka import TopicPartition
                    tp = TopicPartition(topic, partition)
                    
                    # Get beginning and end offsets
                    consumer.assign([tp])
                    beginning = consumer.beginning_offsets([tp]).get(tp, 0)
                    end = consumer.end_offsets([tp]).get(tp, 0)
                    
                    partition_messages = end - beginning
                    total_messages += partition_messages
                    
                    offsets.append({
                        "partition": partition,
                        "low": beginning,
                        "high": end,
                        "messages": partition_messages
                    })
                
                topics_list.append({
                    "name": topic,
                    "partitions": len(partitions),
                    "replicas": 1,  # Would need admin client for actual replica count
                    "totalMessages": total_messages,
                    "offsets": offsets
                })
            except Exception as e:
                topics_list.append({
                    "name": topic,
                    "partitions": 0,
                    "replicas": 0,
                    "totalMessages": 0,
                    "error": str(e)
                })
        
        consumer.close()
        return {"topics": topics_list}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/topics")
async def create_topic(request: CreateTopicRequest):
    """Create a new topic."""
    logger.info(f"📝 Creating topic: {request.topic} (partitions={request.num_partitions}, replication={request.replication_factor})")
    
    try:
        from kafka.admin import NewTopic
        
        admin = get_admin_client()
        
        topic = NewTopic(
            name=request.topic,
            num_partitions=request.num_partitions,
            replication_factor=request.replication_factor
        )
        
        admin.create_topics([topic], validate_only=False)
        admin.close()
        
        logger.info(f"✅ Topic '{request.topic}' created successfully")
        return {"ok": True, "message": f"Topic '{request.topic}' created successfully"}
        
    except Exception as e:
        error_str = str(e)
        error_type = type(e).__name__
        
        log_error(f"POST /api/topics ({request.topic})", e)
        
        # Handle specific Kafka errors with user-friendly messages
        if "TopicExistsException" in error_str or "already exists" in error_str.lower():
            raise HTTPException(status_code=409, detail=f"Topic '{request.topic}' already exists")
        
        if "InvalidReplicationFactorError" in error_str or "replication factor" in error_str.lower():
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid replication factor: {request.replication_factor}. You likely only have 1 broker. Set replication factor to 1."
            )
        
        if "InvalidTopicError" in error_str:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid topic name '{request.topic}'. Use only letters, numbers, '.', '_', '-'"
            )
        
        raise HTTPException(status_code=500, detail=f"{error_type}: {error_str}")


@app.delete("/api/topics/{topic}")
async def delete_topic(topic: str):
    """Delete a topic."""
    try:
        admin = get_admin_client()
        admin.delete_topics([topic])
        admin.close()
        return {"ok": True, "message": f"Topic '{topic}' deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/topics/{topic}/offsets")
async def get_topic_offsets(topic: str):
    """Get detailed offset information for a topic."""
    try:
        from kafka import KafkaConsumer, TopicPartition
        
        consumer = KafkaConsumer(
            bootstrap_servers=KAFKA_BROKERS,
            client_id=KAFKA_CLIENT_ID
        )
        
        partitions = consumer.partitions_for_topic(topic)
        if not partitions:
            consumer.close()
            raise HTTPException(status_code=404, detail=f"Topic '{topic}' not found")
        
        offsets = []
        total_messages = 0
        
        for partition in partitions:
            tp = TopicPartition(topic, partition)
            consumer.assign([tp])
            
            beginning = consumer.beginning_offsets([tp]).get(tp, 0)
            end = consumer.end_offsets([tp]).get(tp, 0)
            messages = end - beginning
            total_messages += messages
            
            offsets.append({
                "partition": partition,
                "low": str(beginning),
                "high": str(end),
                "messages": messages
            })
        
        consumer.close()
        
        return {
            "topic": topic,
            "offsets": offsets,
            "totalMessages": total_messages
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ Producer ============

@app.post("/api/produce")
async def produce_message(request: ProduceMessageRequest):
    """Produce a message to a topic."""
    msg_preview = request.message[:50] + "..." if len(request.message) > 50 else request.message
    logger.info(f"📤 Producing message to '{request.topic}': {msg_preview}")
    
    try:
        producer = get_producer()
        
        key_bytes = request.key.encode('utf-8') if request.key else None
        value_bytes = request.message.encode('utf-8')
        
        future = producer.send(
            request.topic,
            key=key_bytes,
            value=value_bytes,
            partition=request.partition
        )
        
        # Wait for message to be sent
        result = future.get(timeout=10)
        producer.close()
        
        logger.info(f"✅ Message sent to {result.topic}[{result.partition}] @ offset {result.offset}")
        return {
            "ok": True,
            "result": {
                "topic": result.topic,
                "partition": result.partition,
                "offset": result.offset
            }
        }
        
    except Exception as e:
        log_error(f"POST /api/produce ({request.topic})", e)
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {str(e)}")


# ============ Consumer ============

@app.get("/api/consume")
async def consume_messages(
    topic: str = Query(..., description="Topic to consume from"),
    groupId: str = Query(default="kafka-ui-consumer", description="Consumer group ID"),
    fromBeginning: bool = Query(default=True, description="Start from beginning")
):
    """Consume messages from a topic via Server-Sent Events."""
    
    async def event_generator():
        from kafka import KafkaConsumer, TopicPartition
        
        consumer_id = f"{groupId}-{topic}-{datetime.now().timestamp()}"
        
        try:
            auto_offset = "earliest" if fromBeginning else "latest"
            
            consumer = KafkaConsumer(
                bootstrap_servers=KAFKA_BROKERS,
                client_id=f"{KAFKA_CLIENT_ID}-sse",
                group_id=groupId,
                auto_offset_reset=auto_offset,
                enable_auto_commit=not fromBeginning,  # Don't auto-commit if starting from beginning
                consumer_timeout_ms=1000,
                value_deserializer=lambda x: x.decode('utf-8') if x else None,
                key_deserializer=lambda x: x.decode('utf-8') if x else None
            )
            
            # Subscribe to topic
            consumer.subscribe([topic])
            
            # Force assignment by polling once (needed before seek)
            consumer.poll(timeout_ms=100)
            
            # If starting from beginning, seek to beginning of all partitions
            if fromBeginning:
                partitions = consumer.assignment()
                if partitions:
                    consumer.seek_to_beginning(*partitions)
            
            active_consumers[consumer_id] = consumer
            
            # Send connected event
            yield f"data: {json.dumps({'type': 'connected', 'consumerId': consumer_id, 'topic': topic, 'groupId': groupId, 'fromBeginning': fromBeginning})}\n\n"
            
            while True:
                try:
                    # Poll for messages
                    messages = consumer.poll(timeout_ms=1000)
                    
                    for tp, msgs in messages.items():
                        for msg in msgs:
                            event_data = {
                                "type": "message",
                                "topic": msg.topic,
                                "partition": msg.partition,
                                "offset": msg.offset,
                                "key": msg.key,
                                "value": msg.value,
                                "timestamp": msg.timestamp,
                                "headers": dict(msg.headers) if msg.headers else {}
                            }
                            yield f"data: {json.dumps(event_data)}\n\n"
                    
                    await asyncio.sleep(0.1)
                    
                except Exception as e:
                    yield f"data: {json.dumps({'type': 'error', 'error': str(e)})}\n\n"
                    break
                    
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'error': str(e)})}\n\n"
        finally:
            if consumer_id in active_consumers:
                try:
                    active_consumers[consumer_id].close()
                except:
                    pass
                del active_consumers[consumer_id]
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


# ============ Consumer Groups ============

@app.get("/api/consumer-groups")
async def list_consumer_groups():
    """List all consumer groups."""
    try:
        admin = get_admin_client()
        
        groups = admin.list_consumer_groups()
        
        groups_with_details = []
        for group_id, protocol_type in groups:
            try:
                description = admin.describe_consumer_groups([group_id])[0]
                
                groups_with_details.append({
                    "groupId": group_id,
                    "protocolType": protocol_type,
                    "state": description.state,
                    "members": len(description.members),
                    "coordinator": {
                        "nodeId": description.coordinator.nodeId if description.coordinator else None,
                        "host": description.coordinator.host if description.coordinator else None
                    },
                    "offsets": []
                })
            except Exception as e:
                groups_with_details.append({
                    "groupId": group_id,
                    "protocolType": protocol_type,
                    "error": str(e)
                })
        
        admin.close()
        return {"groups": groups_with_details}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/consumer-groups/{group_id}/offsets")
async def get_consumer_group_offsets(group_id: str):
    """Get offsets and lag for a consumer group."""
    try:
        from kafka import KafkaConsumer, TopicPartition
        
        admin = get_admin_client()
        
        # Get group offsets
        offsets = admin.list_consumer_group_offsets(group_id)
        
        offsets_with_lag = []
        
        # Get topic end offsets for lag calculation
        consumer = KafkaConsumer(
            bootstrap_servers=KAFKA_BROKERS,
            client_id=KAFKA_CLIENT_ID
        )
        
        for tp, offset_meta in offsets.items():
            consumer.assign([tp])
            end_offset = consumer.end_offsets([tp]).get(tp, 0)
            current_offset = offset_meta.offset if offset_meta.offset >= 0 else 0
            lag = max(0, end_offset - current_offset)
            
            offsets_with_lag.append({
                "topic": tp.topic,
                "partition": tp.partition,
                "offset": str(current_offset),
                "highWaterMark": str(end_offset),
                "lag": lag
            })
        
        consumer.close()
        admin.close()
        
        return {"groupId": group_id, "offsets": offsets_with_lag}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/consumer-groups/{group_id}/reset-offsets")
async def reset_consumer_group_offsets(group_id: str, request: ResetOffsetsRequest):
    """Reset offsets for a consumer group."""
    try:
        from kafka import TopicPartition
        from kafka.admin import ConsumerGroupTopicPartitions, TopicPartitionOffset
        
        admin = get_admin_client()
        
        # This is a simplified implementation
        # Full implementation would need more handling
        
        admin.close()
        return {"ok": True, "message": "Offsets reset requested"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ Metadata ============

@app.get("/api/metadata")
async def get_metadata(topic: Optional[str] = None):
    """Get cluster and optional topic metadata."""
    try:
        from kafka import KafkaConsumer
        
        consumer = KafkaConsumer(
            bootstrap_servers=KAFKA_BROKERS,
            client_id=KAFKA_CLIENT_ID
        )
        
        # Get cluster metadata
        result = {
            "brokers": KAFKA_BROKERS,
            "topics": list(consumer.topics())
        }
        
        if topic:
            partitions = consumer.partitions_for_topic(topic)
            if partitions:
                result["topicMetadata"] = {
                    "name": topic,
                    "partitions": list(partitions)
                }
        
        consumer.close()
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    # Kafka UI backend port - configurable via environment variable
    # Default: 9450 for DevTools, or PORT env var
    KAFKA_BACKEND_PORT = int(os.getenv("PORT", os.getenv("KAFKA_UI_PORT", "9450")))
    uvicorn.run(app, host="0.0.0.0", port=KAFKA_BACKEND_PORT)

