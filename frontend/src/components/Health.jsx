import React from 'react'
import { 
  Activity, 
  RefreshCw, 
  Server, 
  CheckCircle, 
  XCircle,
  Cpu,
  Globe
} from 'lucide-react'
import './Health.css'

function Health({ health, onRefresh, loading }) {
  const healthyBrokers = health?.brokers?.filter(b => b.healthy).length || 0
  const totalBrokers = health?.brokers?.length || 0
  const healthPercent = totalBrokers > 0 ? (healthyBrokers / totalBrokers) * 100 : 0

  return (
    <div className="health-page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Cluster Health</h2>
          <p className="page-subtitle">Monitor Kafka cluster health and broker status</p>
        </div>
        <button className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      {health ? (
        <>
          <div className="health-overview-section">
            <div className="health-main-card">
              <div className={`health-circle ${healthPercent === 100 ? 'healthy' : 'degraded'}`}>
                <div className="health-circle-inner">
                  <span className="health-percent">{healthPercent.toFixed(0)}%</span>
                  <span className="health-label">Healthy</span>
                </div>
              </div>
              <div className="health-summary">
                <h3>{healthPercent === 100 ? 'All Systems Operational' : 'Cluster Degraded'}</h3>
                <p>{healthyBrokers} of {totalBrokers} brokers are healthy</p>
              </div>
            </div>

            <div className="health-stats">
              <div className="health-stat-card">
                <div className="stat-icon" style={{ background: 'rgba(189, 147, 249, 0.15)' }}>
                  <Cpu size={22} color="var(--accent-purple)" />
                </div>
                <div className="stat-content">
                  <div className="stat-value">{totalBrokers}</div>
                  <div className="stat-label">Total Brokers</div>
                </div>
              </div>
              
              <div className="health-stat-card">
                <div className="stat-icon" style={{ background: 'rgba(0, 255, 157, 0.15)' }}>
                  <CheckCircle size={22} color="var(--accent-green)" />
                </div>
                <div className="stat-content">
                  <div className="stat-value">{healthyBrokers}</div>
                  <div className="stat-label">Healthy</div>
                </div>
              </div>
              
              <div className="health-stat-card">
                <div className="stat-icon" style={{ background: 'rgba(255, 71, 87, 0.15)' }}>
                  <XCircle size={22} color="var(--accent-red)" />
                </div>
                <div className="stat-content">
                  <div className="stat-value">{totalBrokers - healthyBrokers}</div>
                  <div className="stat-label">Unhealthy</div>
                </div>
              </div>
            </div>
          </div>

          <div className="cluster-info-section">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Globe size={18} />
                  Cluster Information
                </h3>
              </div>
              <div className="cluster-info-grid">
                <div className="cluster-info-item">
                  <span className="info-label">Cluster ID</span>
                  <code className="info-value">{health.clusterId || 'N/A'}</code>
                </div>
                <div className="cluster-info-item">
                  <span className="info-label">Controller Node</span>
                  <code className="info-value">Node {health.controller || 'N/A'}</code>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Server size={18} />
                Broker Status
              </h3>
            </div>
            <div className="brokers-grid">
              {health.brokers?.map((broker, index) => (
                <div 
                  key={broker.nodeId} 
                  className={`broker-card ${broker.healthy ? 'healthy' : 'unhealthy'}`}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="broker-header">
                    <div className={`broker-status-dot ${broker.healthy ? 'healthy' : 'unhealthy'}`} />
                    <span className="broker-id">Broker {broker.nodeId}</span>
                  </div>
                  <div className="broker-details">
                    <div className="broker-detail">
                      <span className="detail-label">Host</span>
                      <code className="detail-value">{broker.host}</code>
                    </div>
                    <div className="broker-detail">
                      <span className="detail-label">Port</span>
                      <code className="detail-value">{broker.port}</code>
                    </div>
                  </div>
                  <div className={`broker-status-badge ${broker.healthy ? 'healthy' : 'unhealthy'}`}>
                    {broker.healthy ? (
                      <>
                        <CheckCircle size={14} />
                        Healthy
                      </>
                    ) : (
                      <>
                        <XCircle size={14} />
                        Unhealthy
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="card">
          <div className="empty-state">
            <Activity size={48} />
            <h3>Loading cluster health...</h3>
            <p>Fetching health information from brokers</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default Health

