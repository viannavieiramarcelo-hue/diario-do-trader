import { createContext, useContext, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import PropTypes from 'prop-types'
import { AlertTriangle, CheckCircle, Info, X, XCircle } from 'lucide-react'

/**
 * Contexto de Toast Notifications
 */
const ToastContext = createContext(null)

/**
 * Hook para usar o sistema de toast
 * @returns {Object} Funções para mostrar toasts
 * @example
 * const toast = useToast()
 * toast.success('Operação concluída!')
 * toast.error('Erro ao processar')
 */
export const useToast = () => {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast deve ser usado dentro de ToastProvider')
  }
  return context
}

/**
 * Ícones para cada tipo de toast
 */

/**
 * Componente individual de Toast
 */
function Toast({ id, type, message, onClose }) {
  const colors = {
    success: {
      bg: 'rgba(34, 197, 94, 0.1)',
      border: '#22c55e',
      text: '#22c55e',
      icon: '#22c55e'
    },
    error: {
      bg: 'rgba(239, 68, 68, 0.1)',
      border: '#ef4444',
      text: '#ef4444',
      icon: '#ef4444'
    },
    warning: {
      bg: 'rgba(251, 191, 36, 0.1)',
      border: '#fbbf24',
      text: '#fbbf24',
      icon: '#fbbf24'
    },
    info: {
      bg: 'rgba(59, 130, 246, 0.1)',
      border: '#3b82f6',
      text: '#3b82f6',
      icon: '#3b82f6'
    }
  }

  const style = colors[type] || colors.info

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.95 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '12px',
        padding: '16px',
        backgroundColor: style.bg,
        border: `1px solid ${style.border}`,
        borderRadius: '12px',
        minWidth: '320px',
        maxWidth: '420px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
        backdropFilter: 'blur(8px)',
        cursor: 'pointer'
      }}
      onClick={() => onClose(id)}
    >
      {/* Ícone */}
      <div style={{ color: style.icon, flexShrink: 0, marginTop: '2px' }}>
        {type === 'success' && <CheckCircle width="20" height="20" />}
        {type === 'error' && <XCircle width="20" height="20" />}
        {type === 'warning' && <AlertTriangle width="20" height="20" />}
        {type === 'info' && <Info width="20" height="20" />}
      </div>

      {/* Mensagem */}
      <div style={{ flex: 1 }}>
        <p
          style={{
            margin: 0,
            fontSize: '0.9rem',
            lineHeight: '1.5',
            color: '#f4f4f5',
            fontWeight: 500
          }}
        >
          {message}
        </p>
      </div>

      {/* Botão Fechar */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          onClose(id)
        }}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#a1a1aa',
          cursor: 'pointer',
          padding: '4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '4px',
          transition: 'all 0.2s'
        }}
        onMouseOver={(e) => {
          e.target.style.color = '#f4f4f5'
          e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'
        }}
        onMouseOut={(e) => {
          e.target.style.color = '#a1a1aa'
          e.target.style.backgroundColor = 'transparent'
        }}
        aria-label="Fechar notificação"
      >
        <X width="16" height="16" />
      </button>
    </motion.div>
  )
}

Toast.propTypes = {
  id: PropTypes.string.isRequired,
  type: PropTypes.oneOf(['success', 'error', 'warning', 'info']).isRequired,
  message: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired
}

/**
 * Provider do sistema de Toast
 * @component
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  // Adiciona um novo toast
  const addToast = useCallback((type, message, duration = 5000) => {
    const id = `toast-${Date.now()}-${Math.random()}`

    setToasts((prev) => [...prev, { id, type, message }])

    // Auto-remove após duração
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id)
      }, duration)
    }

    return id
  }, [])

  // Remove um toast
  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  // Funções helpers
  const toast = {
    success: (message, duration) => addToast('success', message, duration),
    error: (message, duration) => addToast('error', message, duration),
    warning: (message, duration) => addToast('warning', message, duration),
    info: (message, duration) => addToast('info', message, duration)
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Container de Toasts */}
      <div
        style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 100000,
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          pointerEvents: 'none'
        }}
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <div key={toast.id} style={{ pointerEvents: 'auto' }}>
              <Toast {...toast} onClose={removeToast} />
            </div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

ToastProvider.propTypes = {
  children: PropTypes.node.isRequired
}
