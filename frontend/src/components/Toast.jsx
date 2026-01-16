import React from 'react'
import { CheckCircle, XCircle, Info } from 'lucide-react'

function Toast({ message, type }) {
  const icons = {
    success: <CheckCircle size={20} color="var(--accent-green)" />,
    error: <XCircle size={20} color="var(--accent-red)" />,
    info: <Info size={20} color="var(--accent-cyan)" />
  }

  return (
    <div className={`toast ${type}`}>
      {icons[type] || icons.info}
      <span>{message}</span>
    </div>
  )
}

export default Toast

