import React, { useState } from 'react'
import { Users, RefreshCw, Eye, X, TrendingDown } from 'lucide-react'
import './ConsumerGroups.css'

const API_BASE = '/api'

function ConsumerGroups({ groups, onRefresh, loading }) {
  const [showDetailsModal, setShowDetailsModal] = useState(null)
  const [groupOffsets, setGroupOffsets] = useState(null)
  const [loadingOffsets, setLoadingOffsets] = useState(false)

  const viewGroupDetails = async (group) => {
    setShowDetailsModal(group)
    setLoadingOffsets(true)
    
    try {
      const res = await fetch(`${API_BASE}/consumer-groups/${encodeURIComponent(group.groupId)}/offsets`)
      const data = await res.json()
      setGroupOffsets(data)
    } catch (err) {
      console.error('Failed to fetch group offsets:', err)
    } finally {
      setLoadingOffsets(false)
    }
  }

  const getStateClass = (state) => {
    switch (state) {
      case 'Stable': return 'badge-success'
      case 'Empty': return 'badge-warning'
      case 'Dead': return 'badge-error'
      default: return 'badge-info'
    }
  }

  const getTotalLag = (offsets) => {
    if (!offsets?.offsets) return 0
    return offsets.offsets.reduce((sum, o) => sum + (o.lag || 0), 0)
  }

  return (
    <div className="groups-page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Consumer Groups</h2>
          <p className="page-subtitle">Monitor and manage Kafka consumer groups</p>
        </div>
        <button className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Group ID</th>
                <th>State</th>
                <th>Members</th>
                <th>Protocol</th>
                <th>Coordinator</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {groups.length > 0 ? (
                groups.map((group, index) => (
                  <tr key={group.groupId} style={{ animationDelay: `${index * 0.03}s` }}>
                    <td>
                      <code className="group-id-cell">{group.groupId}</code>
                    </td>
                    <td>
                      <span className={`badge ${getStateClass(group.state)}`}>
                        {group.state || 'Unknown'}
                      </span>
                    </td>
                    <td>
                      <span className="member-count">{group.members || 0}</span>
                    </td>
                    <td>
                      <span className="protocol">{group.protocolType || 'N/A'}</span>
                    </td>
                    <td>
                      {group.coordinator ? (
                        <code className="coordinator">
                          Node {group.coordinator.nodeId}
                        </code>
                      ) : 'N/A'}
                    </td>
                    <td>
                      <button 
                        className="btn btn-sm btn-secondary"
                        onClick={() => viewGroupDetails(group)}
                        title="View Details"
                      >
                        <Eye size={14} />
                        View Lag
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">
                    <div className="empty-state">
                      <Users size={40} />
                      <h3>No consumer groups found</h3>
                      <p>Consumer groups will appear when consumers connect</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Group Details Modal */}
      {showDetailsModal && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(null)}>
          <div className="modal-content modal-large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Consumer Group Details</h3>
              <button className="modal-close" onClick={() => setShowDetailsModal(null)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="group-details">
              <div className="group-summary">
                <div className="summary-item">
                  <span className="summary-label">Group ID</span>
                  <code className="summary-value">{showDetailsModal.groupId}</code>
                </div>
                <div className="summary-item">
                  <span className="summary-label">State</span>
                  <span className={`badge ${getStateClass(showDetailsModal.state)}`}>
                    {showDetailsModal.state || 'Unknown'}
                  </span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Members</span>
                  <span className="summary-value">{showDetailsModal.members || 0}</span>
                </div>
                {groupOffsets && (
                  <div className="summary-item lag-highlight">
                    <span className="summary-label">
                      <TrendingDown size={14} />
                      Total Lag
                    </span>
                    <span className="lag-value">{getTotalLag(groupOffsets).toLocaleString()}</span>
                  </div>
                )}
              </div>

              {loadingOffsets ? (
                <div className="loading-section">
                  <span className="loading-spinner" />
                  Loading offset details...
                </div>
              ) : groupOffsets?.offsets?.length > 0 ? (
                <div className="offsets-section">
                  <h4>Partition Offsets & Lag</h4>
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Topic</th>
                          <th>Partition</th>
                          <th>Current Offset</th>
                          <th>High Watermark</th>
                          <th>Lag</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groupOffsets.offsets.map((offset, idx) => (
                          <tr key={idx}>
                            <td><code>{offset.topic}</code></td>
                            <td>{offset.partition}</td>
                            <td>{offset.offset}</td>
                            <td>{offset.highWaterMark}</td>
                            <td>
                              <span className={`lag-badge ${offset.lag > 0 ? 'has-lag' : ''}`}>
                                {offset.lag || 0}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="no-offsets">
                  No offset information available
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

export default ConsumerGroups

