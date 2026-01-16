import React from 'react'
import { 
  LayoutDashboard, 
  Database, 
  Send, 
  Download, 
  Users, 
  Activity 
} from 'lucide-react'
import './Sidebar.css'

const menuItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'topics', label: 'Topics', icon: Database },
  { id: 'producer', label: 'Producer', icon: Send },
  { id: 'consumer', label: 'Consumer', icon: Download },
  { id: 'groups', label: 'Consumer Groups', icon: Users },
  { id: 'health', label: 'Health', icon: Activity },
]

function Sidebar({ activeTab, onTabChange, isConsuming }) {
  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const Icon = item.icon
          const showLive = item.id === 'consumer' && isConsuming
          return (
            <button
              key={item.id}
              className={`sidebar-item ${activeTab === item.id ? 'active' : ''} ${showLive ? 'consuming' : ''}`}
              onClick={() => onTabChange(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
              {showLive && <span className="live-badge">LIVE</span>}
            </button>
          )
        })}
      </nav>
      
      <div className="sidebar-footer">
        <div className="sidebar-branding">
          <span>Powered by</span>
          <span className="brand-text">Apache Kafka</span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar

