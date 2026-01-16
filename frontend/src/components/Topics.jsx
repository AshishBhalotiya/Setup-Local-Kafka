import React, { useState } from 'react'
import { 
  Database, 
  Plus, 
  Trash2, 
  Eye, 
  RefreshCw,
  X,
  AlertTriangle
} from 'lucide-react'
import './Topics.css'

// Kafka topic name validation: only alphanumerics, '.', '_', '-'
const TOPIC_NAME_REGEX = /^[a-zA-Z0-9._-]+$/
const validateTopicName = (name) => {
  if (!name || !name.trim()) return 'Topic name is required'
  if (name.length > 249) return 'Topic name must be 249 characters or less'
  if (!TOPIC_NAME_REGEX.test(name)) {
    return "Topic name can only contain letters, numbers, '.', '_', and '-' (no spaces)"
  }
  return null
}

function Topics({ topics, onCreateTopic, onDeleteTopic, onRefresh, loading }) {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(null)
  const [createForm, setCreateForm] = useState({
    topic: '',
    num_partitions: 1,
    replication_factor: 1
  })
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [topicError, setTopicError] = useState(null)

  const handleTopicNameChange = (e) => {
    const value = e.target.value
    setCreateForm(prev => ({ ...prev, topic: value }))
    // Validate as user types
    if (value) {
      setTopicError(validateTopicName(value))
    } else {
      setTopicError(null)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    
    const error = validateTopicName(createForm.topic)
    if (error) {
      setTopicError(error)
      return
    }
    
    setCreating(true)
    const success = await onCreateTopic(createForm)
    setCreating(false)
    
    if (success) {
      setShowCreateModal(false)
      setCreateForm({ topic: '', num_partitions: 1, replication_factor: 1 })
      setTopicError(null)
    }
  }

  const handleDelete = async () => {
    if (!showDeleteModal) return
    
    setDeleting(true)
    await onDeleteTopic(showDeleteModal)
    setDeleting(false)
    setShowDeleteModal(null)
  }

  return (
    <div className="topics-page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Topic Management</h2>
          <p className="page-subtitle">Create, view, and manage Kafka topics</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={16} />
            Create Topic
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Topic Name</th>
                <th>Partitions</th>
                <th>Replicas</th>
                <th>Messages</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {topics.length > 0 ? (
                topics.map((topic, index) => (
                  <tr key={topic.name} style={{ animationDelay: `${index * 0.03}s` }}>
                    <td>
                      <code className="topic-name-cell">{topic.name}</code>
                    </td>
                    <td>
                      <span className="badge badge-info">{topic.partitions}</span>
                    </td>
                    <td>
                      <span className="badge badge-purple">{topic.replicas}</span>
                    </td>
                    <td>
                      <span className="message-count">{(topic.totalMessages || 0).toLocaleString()}</span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="btn btn-sm btn-secondary"
                          onClick={() => setShowDetailsModal(topic)}
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        <button 
                          className="btn btn-sm btn-danger"
                          onClick={() => setShowDeleteModal(topic.name)}
                          title="Delete Topic"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5">
                    <div className="empty-state">
                      <Database size={40} />
                      <h3>No topics found</h3>
                      <p>Create your first topic to get started</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Topic Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setTopicError(null); }}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Topic</h3>
              <button className="modal-close" onClick={() => { setShowCreateModal(false); setTopicError(null); }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Topic Name</label>
                <input
                  type="text"
                  className={`form-input ${topicError ? 'input-error' : ''}`}
                  placeholder="my-topic-name"
                  value={createForm.topic}
                  onChange={handleTopicNameChange}
                  required
                  autoFocus
                />
                {topicError && (
                  <span className="error-text">
                    <AlertTriangle size={12} /> {topicError}
                  </span>
                )}
                <span className="form-hint">
                  Only letters, numbers, '.', '_', and '-' allowed (no spaces)
                </span>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Partitions</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="100"
                    value={createForm.num_partitions}
                    onChange={e => setCreateForm(prev => ({ ...prev, num_partitions: Math.max(1, parseInt(e.target.value) || 1) }))}
                  />
                  <span className="form-hint">Number of partitions for parallelism</span>
                </div>
                <div className="form-group">
                  <label className="form-label">Replication Factor</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="3"
                    value={createForm.replication_factor}
                    onChange={e => setCreateForm(prev => ({ ...prev, replication_factor: Math.max(1, parseInt(e.target.value) || 1) }))}
                  />
                  <span className="form-hint">
                    ⚠️ Cannot exceed broker count (local = 1)
                  </span>
                </div>
              </div>
              {createForm.replication_factor > 1 && (
                <div className="warning-box">
                  <AlertTriangle size={14} />
                  <span>
                    Replication factor {createForm.replication_factor} requires at least {createForm.replication_factor} brokers. 
                    Local Kafka typically has only 1 broker. Set to 1 for local development.
                  </span>
                </div>
              )}
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowCreateModal(false); setTopicError(null); }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating || topicError || !createForm.topic}>
                  {creating ? <span className="loading-spinner" /> : <Plus size={16} />}
                  Create Topic
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(null)}>
          <div className="modal-content delete-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Delete Topic</h3>
              <button className="modal-close" onClick={() => setShowDeleteModal(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="delete-warning">
              <AlertTriangle size={48} color="var(--accent-red)" />
              <p>Are you sure you want to delete topic <strong>{showDeleteModal}</strong>?</p>
              <p className="warning-text">This action cannot be undone. All messages in this topic will be permanently deleted.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDeleteModal(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? <span className="loading-spinner" /> : <Trash2 size={16} />}
                Delete Topic
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Topic Details Modal */}
      {showDetailsModal && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Topic Details</h3>
              <button className="modal-close" onClick={() => setShowDetailsModal(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="topic-details">
              <div className="detail-row">
                <span className="detail-label">Topic Name</span>
                <code className="detail-value">{showDetailsModal.name}</code>
              </div>
              <div className="detail-row">
                <span className="detail-label">Total Messages</span>
                <span className="detail-value">{(showDetailsModal.totalMessages || 0).toLocaleString()}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Partitions</span>
                <span className="detail-value">{showDetailsModal.partitions}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Replicas</span>
                <span className="detail-value">{showDetailsModal.replicas}</span>
              </div>
              
              {showDetailsModal.offsets && showDetailsModal.offsets.length > 0 && (
                <div className="partition-details">
                  <h4>Partition Offsets</h4>
                  <div className="partition-grid">
                    {showDetailsModal.offsets.map(offset => (
                      <div key={offset.partition} className="partition-card">
                        <div className="partition-header">Partition {offset.partition}</div>
                        <div className="partition-info">
                          <span>Low: {offset.low}</span>
                          <span>High: {offset.high}</span>
                          <span>Messages: {offset.messages || (parseInt(offset.high) - parseInt(offset.low))}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailsModal(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Topics


