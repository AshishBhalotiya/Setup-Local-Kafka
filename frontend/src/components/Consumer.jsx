import React, { useRef, useEffect } from 'react'
import { Download, Play, Square, Trash2, Terminal } from 'lucide-react'
import './Consumer.css'

// Consumer now receives state from App so it persists across tab switches
function Consumer({ 
  topics, 
  config, 
  setConfig, 
  isConsuming, 
  messages, 
  onStart, 
  onStop, 
  onClear 
}) {
  const logContainerRef = useRef(null)

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight
    }
  }, [messages])

  const formatTimestamp = (ts) => {
    if (!ts) return ''
    try {
      const date = new Date(typeof ts === 'number' ? ts : ts)
      return date.toLocaleTimeString()
    } catch {
      return ts
    }
  }

  return (
    <div className="consumer-page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Message Consumer</h2>
          <p className="page-subtitle">Real-time message consumption from Kafka topics</p>
        </div>
      </div>

      <div className="consumer-layout">
        <div className="card consumer-config">
          <div className="card-header">
            <h3 className="card-title">
              <Download size={18} />
              Consumer Configuration
            </h3>
          </div>
          
          <div className="config-form">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Topic</label>
                <select
                  className="form-select"
                  value={config.topic}
                  onChange={e => setConfig(prev => ({ ...prev, topic: e.target.value }))}
                  disabled={isConsuming}
                >
                  <option value="">Select a topic</option>
                  {topics.map(topic => (
                    <option key={topic.name} value={topic.name}>
                      {topic.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Consumer Group ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={config.groupId}
                  onChange={e => setConfig(prev => ({ ...prev, groupId: e.target.value }))}
                  disabled={isConsuming}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Start From</label>
                <select
                  className="form-select"
                  value={config.fromBeginning.toString()}
                  onChange={e => setConfig(prev => ({ ...prev, fromBeginning: e.target.value === 'true' }))}
                  disabled={isConsuming}
                >
                  <option value="true">Beginning</option>
                  <option value="false">Latest</option>
                </select>
              </div>
            </div>
            
            <div className="control-buttons">
              {!isConsuming ? (
                <button 
                  className="btn btn-primary"
                  onClick={onStart}
                  disabled={!config.topic}
                >
                  <Play size={16} />
                  Start Consumer
                </button>
              ) : (
                <button className="btn btn-danger" onClick={onStop}>
                  <Square size={16} />
                  Stop Consumer
                </button>
              )}
              <button className="btn btn-secondary" onClick={onClear}>
                <Trash2 size={16} />
                Clear Log
              </button>
            </div>
          </div>
        </div>

        <div className="card message-log-card">
          <div className="card-header">
            <h3 className="card-title">
              <Terminal size={18} />
              Message Log
              {isConsuming && <span className="consuming-badge">LIVE</span>}
            </h3>
            <span className="message-count">{messages.length} messages</span>
          </div>
          
          <div className="log-container" ref={logContainerRef}>
            {messages.length > 0 ? (
              messages.map((msg, index) => (
                <div 
                  key={index} 
                  className={`log-entry ${msg.type || 'message'}`}
                >
                  {msg.type === 'message' ? (
                    <>
                      <div className="log-meta">
                        <span>P{msg.partition}</span>
                        <span>Offset: {msg.offset}</span>
                        <span>{formatTimestamp(msg.timestamp)}</span>
                        {msg.key && <span>Key: {msg.key}</span>}
                      </div>
                      <div className="log-value">{msg.value}</div>
                    </>
                  ) : msg.type === 'connected' ? (
                    <div className="log-system">
                      ✓ Connected to {msg.topic} (Group: {msg.groupId})
                    </div>
                  ) : msg.type === 'error' ? (
                    <div className="log-error">✗ {msg.error}</div>
                  ) : (
                    <div className="log-system">{msg.message}</div>
                  )}
                </div>
              ))
            ) : (
              <div className="log-empty">
                <Terminal size={40} />
                <p>No messages yet. Start the consumer to see messages.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Consumer

