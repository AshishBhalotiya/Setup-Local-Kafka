import React, { useState } from 'react'
import { Send, Zap, CheckCircle } from 'lucide-react'
import './Producer.css'

function Producer({ topics, onProduce }) {
  const [form, setForm] = useState({
    topic: '',
    key: '',
    message: '',
    partition: ''
  })
  const [sending, setSending] = useState(false)
  const [lastResult, setLastResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.topic || !form.message.trim()) return

    setSending(true)
    const result = await onProduce({
      topic: form.topic,
      key: form.key || null,
      message: form.message,
      partition: form.partition ? parseInt(form.partition) : null
    })
    setSending(false)

    if (result) {
      setLastResult(result.result)
      setForm(prev => ({ ...prev, key: '', message: '' }))
    }
  }

  return (
    <div className="producer-page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Message Producer</h2>
          <p className="page-subtitle">Send messages to Kafka topics</p>
        </div>
      </div>

      <div className="producer-layout">
        <div className="card producer-card">
          <div className="card-header">
            <h3 className="card-title">
              <Send size={18} />
              Produce Message
            </h3>
          </div>
          
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Topic *</label>
                <select
                  className="form-select"
                  value={form.topic}
                  onChange={e => setForm(prev => ({ ...prev, topic: e.target.value }))}
                  required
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
                <label className="form-label">Partition (optional)</label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="Auto"
                  min="0"
                  value={form.partition}
                  onChange={e => setForm(prev => ({ ...prev, partition: e.target.value }))}
                />
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Message Key (optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="Optional message key for partitioning"
                value={form.key}
                onChange={e => setForm(prev => ({ ...prev, key: e.target.value }))}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Message *</label>
              <textarea
                className="form-textarea"
                placeholder="Enter your message content here...&#10;&#10;Supports JSON, plain text, or any string content."
                value={form.message}
                onChange={e => setForm(prev => ({ ...prev, message: e.target.value }))}
                required
              />
            </div>
            
            <button 
              type="submit" 
              className="btn btn-primary btn-large"
              disabled={sending || !form.topic || !form.message.trim()}
            >
              {sending ? (
                <>
                  <span className="loading-spinner" />
                  Sending...
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Send Message
                </>
              )}
            </button>
          </form>
        </div>

        <div className="card result-card">
          <div className="card-header">
            <h3 className="card-title">
              <CheckCircle size={18} />
              Last Result
            </h3>
          </div>
          
          {lastResult ? (
            <div className="result-content">
              <div className="result-success">
                <CheckCircle size={32} color="var(--accent-green)" />
                <span>Message Sent Successfully!</span>
              </div>
              <div className="result-details">
                <div className="result-item">
                  <span className="result-label">Topic</span>
                  <code className="result-value">{lastResult.topic}</code>
                </div>
                <div className="result-item">
                  <span className="result-label">Partition</span>
                  <code className="result-value">{lastResult.partition}</code>
                </div>
                <div className="result-item">
                  <span className="result-label">Offset</span>
                  <code className="result-value">{lastResult.offset}</code>
                </div>
              </div>
            </div>
          ) : (
            <div className="result-empty">
              <Send size={40} />
              <p>Send a message to see the result here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Producer

