import React, { useState, useEffect, useCallback, useRef } from 'react'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import Overview from './components/Overview'
import Topics from './components/Topics'
import Producer from './components/Producer'
import Consumer from './components/Consumer'
import ConsumerGroups from './components/ConsumerGroups'
import Health from './components/Health'
import Toast from './components/Toast'
import './App.css'

const API_BASE = '/api'

function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [brokerInfo, setBrokerInfo] = useState(null)
  const [topics, setTopics] = useState([])
  const [consumerGroups, setConsumerGroups] = useState([])
  const [clusterHealth, setClusterHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toasts, setToasts] = useState([])
  
  // Consumer state lifted to App level so it persists across tab switches
  const [consumerConfig, setConsumerConfig] = useState({
    topic: '',
    groupId: 'kafka-ui-consumer',
    fromBeginning: true
  })
  const [isConsuming, setIsConsuming] = useState(false)
  const [consumerMessages, setConsumerMessages] = useState([])
  const eventSourceRef = useRef(null)
  
  // Cleanup consumer on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
    }
  }, [])
  
  const startConsumer = useCallback(() => {
    if (!consumerConfig.topic) return
    
    const url = `/api/consume?topic=${encodeURIComponent(consumerConfig.topic)}&groupId=${encodeURIComponent(consumerConfig.groupId)}&fromBeginning=${consumerConfig.fromBeginning}`
    
    eventSourceRef.current = new EventSource(url)
    setIsConsuming(true)
    
    setConsumerMessages(prev => [...prev, {
      type: 'info',
      message: `Starting consumer for topic: ${consumerConfig.topic}`,
      timestamp: new Date().toISOString()
    }])
    
    eventSourceRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        setConsumerMessages(prev => [...prev.slice(-499), data])
      } catch (e) {
        console.error('Failed to parse message:', e)
      }
    }
    
    eventSourceRef.current.onerror = () => {
      setConsumerMessages(prev => [...prev, {
        type: 'error',
        error: 'Connection lost. Consumer stopped.',
        timestamp: new Date().toISOString()
      }])
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }
      setIsConsuming(false)
    }
  }, [consumerConfig])
  
  const stopConsumer = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }
    setIsConsuming(false)
    setConsumerMessages(prev => [...prev, {
      type: 'info',
      message: 'Consumer stopped',
      timestamp: new Date().toISOString()
    }])
  }, [])
  
  const clearConsumerMessages = useCallback(() => {
    setConsumerMessages([])
  }, [])

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 4000)
  }, [])

  const fetchBrokerInfo = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/info`)
      const data = await res.json()
      setBrokerInfo(data)
    } catch (err) {
      console.error('Failed to fetch broker info:', err)
    }
  }, [])

  const fetchTopics = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/topics`)
      const data = await res.json()
      setTopics(data.topics || [])
    } catch (err) {
      console.error('Failed to fetch topics:', err)
      addToast('Failed to load topics', 'error')
    }
  }, [addToast])

  const fetchConsumerGroups = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/consumer-groups`)
      const data = await res.json()
      setConsumerGroups(data.groups || [])
    } catch (err) {
      console.error('Failed to fetch consumer groups:', err)
    }
  }, [])

  const fetchClusterHealth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/cluster/health`)
      const data = await res.json()
      setClusterHealth(data)
    } catch (err) {
      console.error('Failed to fetch cluster health:', err)
    }
  }, [])

  const refreshAll = useCallback(async () => {
    setLoading(true)
    await Promise.all([
      fetchBrokerInfo(),
      fetchTopics(),
      fetchConsumerGroups(),
      fetchClusterHealth()
    ])
    setLoading(false)
  }, [fetchBrokerInfo, fetchTopics, fetchConsumerGroups, fetchClusterHealth])

  useEffect(() => {
    refreshAll()
    const interval = setInterval(refreshAll, 30000)
    return () => clearInterval(interval)
  }, [refreshAll])

  const createTopic = async (topicData) => {
    try {
      const res = await fetch(`${API_BASE}/topics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(topicData)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to create topic')
      addToast(`Topic "${topicData.topic}" created successfully`, 'success')
      await fetchTopics()
      return true
    } catch (err) {
      addToast(err.message, 'error')
      return false
    }
  }

  const deleteTopic = async (topicName) => {
    try {
      const res = await fetch(`${API_BASE}/topics/${encodeURIComponent(topicName)}`, {
        method: 'DELETE'
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to delete topic')
      addToast(`Topic "${topicName}" deleted`, 'success')
      await fetchTopics()
      return true
    } catch (err) {
      addToast(err.message, 'error')
      return false
    }
  }

  const produceMessage = async (messageData) => {
    try {
      const res = await fetch(`${API_BASE}/produce`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(messageData)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to produce message')
      addToast('Message sent successfully', 'success')
      return data
    } catch (err) {
      addToast(err.message, 'error')
      return null
    }
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <Overview 
            topics={topics} 
            consumerGroups={consumerGroups} 
            clusterHealth={clusterHealth}
            loading={loading}
            onRefresh={refreshAll}
          />
        )
      case 'topics':
        return (
          <Topics 
            topics={topics} 
            onCreateTopic={createTopic}
            onDeleteTopic={deleteTopic}
            onRefresh={fetchTopics}
            loading={loading}
          />
        )
      case 'producer':
        return (
          <Producer 
            topics={topics}
            onProduce={produceMessage}
          />
        )
      case 'consumer':
        return (
          <Consumer 
            topics={topics}
            config={consumerConfig}
            setConfig={setConsumerConfig}
            isConsuming={isConsuming}
            messages={consumerMessages}
            onStart={startConsumer}
            onStop={stopConsumer}
            onClear={clearConsumerMessages}
          />
        )
      case 'groups':
        return (
          <ConsumerGroups 
            groups={consumerGroups}
            onRefresh={fetchConsumerGroups}
            loading={loading}
          />
        )
      case 'health':
        return (
          <Health 
            health={clusterHealth}
            onRefresh={fetchClusterHealth}
            loading={loading}
          />
        )
      default:
        return <Overview topics={topics} consumerGroups={consumerGroups} clusterHealth={clusterHealth} />
    }
  }

  return (
    <div className="app">
      <Header brokerInfo={brokerInfo} />
      <div className="app-layout">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} isConsuming={isConsuming} />
        <main className="main-content">
          {renderContent()}
        </main>
      </div>
      <div className="toast-container">
        {toasts.map(toast => (
          <Toast key={toast.id} {...toast} />
        ))}
      </div>
    </div>
  )
}

export default App

