import React from 'react'
import { Zap, Server, RefreshCw } from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import './Header.css'

function Header({ brokerInfo }) {
  return (
    <header className="header">
      <div className="header-brand">
        <div className="header-logo">
          <Zap size={28} />
        </div>
        <div className="header-title">
          <h1>Kafka Manager</h1>
          <span className="header-version">v2.0</span>
        </div>
      </div>
      
      <div className="header-status">
        <ThemeToggle />
        {brokerInfo ? (
          <>
            <div className="status-indicator connected">
              <span className="status-dot"></span>
              <span>Connected</span>
            </div>
            <div className="broker-info">
              <Server size={16} />
              <code>{brokerInfo.brokers?.join(', ')}</code>
            </div>
          </>
        ) : (
          <div className="status-indicator connecting">
            <RefreshCw size={16} className="spin" />
            <span>Connecting...</span>
          </div>
        )}
      </div>
    </header>
  )
}

export default Header
