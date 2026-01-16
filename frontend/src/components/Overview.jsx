import React from 'react'
import { 
  Database, 
  Layers, 
  MessageSquare, 
  Users,
  RefreshCw,
  Server,
  CheckCircle,
  AlertTriangle
} from 'lucide-react'
import './Overview.css'

function Overview({ topics, consumerGroups, clusterHealth, loading, onRefresh }) {
  const totalTopics = topics.length
  const totalPartitions = topics.reduce((sum, t) => sum + (t.partitions || 0), 0)
  const totalMessages = topics.reduce((sum, t) => sum + (t.totalMessages || 0), 0)
  const activeGroups = consumerGroups.filter(g => g.state === 'Stable').length
  
  const healthyBrokers = clusterHealth?.brokers?.filter(b => b.healthy).length || 0
  const totalBrokers = clusterHealth?.brokers?.length || 0
  const healthPercent = totalBrokers > 0 ? (healthyBrokers / totalBrokers) * 100 : 0

  return (
    <div className="overview">
      <div className="page-header">
        <div>
          <h2 className="page-title">Dashboard Overview</h2>
          <p className="page-subtitle">Real-time Kafka cluster metrics and statistics</p>
        </div>
        <button className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(0, 255, 157, 0.15)' }}>
            <Database size={22} color="var(--accent-green)" />
          </div>
          <div className="stat-value">{totalTopics}</div>
          <div className="stat-label">Topics</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(0, 212, 255, 0.15)' }}>
            <Layers size={22} color="var(--accent-cyan)" />
          </div>
          <div className="stat-value">{totalPartitions}</div>
          <div className="stat-label">Partitions</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(189, 147, 249, 0.15)' }}>
            <MessageSquare size={22} color="var(--accent-purple)" />
          </div>
          <div className="stat-value">{totalMessages.toLocaleString()}</div>
          <div className="stat-label">Messages</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(255, 107, 53, 0.15)' }}>
            <Users size={22} color="var(--accent-orange)" />
          </div>
          <div className="stat-value">{activeGroups}</div>
          <div className="stat-label">Active Groups</div>
        </div>
      </div>

      <div className="overview-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Database size={18} />
              Recent Topics
            </h3>
          </div>
          {topics.length > 0 ? (
            <div className="topics-list">
              {topics.slice(0, 6).map((topic, index) => (
                <div key={topic.name} className="topic-item" style={{ animationDelay: `${index * 0.05}s` }}>
                  <div className="topic-info">
                    <span className="topic-name">{topic.name}</span>
                    <div className="topic-meta">
                      <span>{topic.partitions} partitions</span>
                      <span>•</span>
                      <span>{(topic.totalMessages || 0).toLocaleString()} msgs</span>
                    </div>
                  </div>
                  <span className="badge badge-info">{topic.replicas} rep</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Database size={40} />
              <p>No topics available</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Server size={18} />
              Cluster Health
            </h3>
          </div>
          
          {clusterHealth ? (
            <div className="health-overview">
              <div className="health-status">
                <div className={`health-indicator ${healthPercent === 100 ? 'healthy' : 'degraded'}`}>
                  {healthPercent === 100 ? (
                    <CheckCircle size={48} />
                  ) : (
                    <AlertTriangle size={48} />
                  )}
                </div>
                <div className="health-info">
                  <span className="health-percentage">{healthPercent.toFixed(0)}%</span>
                  <span className="health-label">Cluster Health</span>
                </div>
              </div>
              
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${healthPercent}%` }}
                />
              </div>
              
              <div className="brokers-summary">
                <span>{healthyBrokers} of {totalBrokers} brokers healthy</span>
              </div>
              
              <div className="cluster-info">
                <div className="info-item">
                  <span className="info-label">Cluster ID</span>
                  <code className="info-value">{clusterHealth.clusterId || 'N/A'}</code>
                </div>
                <div className="info-item">
                  <span className="info-label">Controller</span>
                  <code className="info-value">Node {clusterHealth.controller || 'N/A'}</code>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <Server size={40} />
              <p>Loading cluster health...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Overview

