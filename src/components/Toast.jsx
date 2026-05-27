import { createContext, useContext, useState, useCallback } from 'react'
import PropTypes from 'prop-types'
import { AlertTriangle, CheckCircle, Info, X, XCircle } from 'lucide-react'

import './Toast.css'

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
  return (
    <div
      className={`toast-item toast-item--${type}`}
      onClick={() => onClose(id)}
      role="status"
    >
      <div className={`toast-item__icon toast-item__icon--${type}`}>
        {type === 'success' && <CheckCircle width="20" height="20" />}
        {type === 'error' && <XCircle width="20" height="20" />}
        {type === 'warning' && <AlertTriangle width="20" height="20" />}
        {type === 'info' && <Info width="20" height="20" />}
      </div>

      <p className="toast-item__message">{message}</p>

      <button
        type="button"
        className="toast-item__close"
        onClick={(e) => {
          e.stopPropagation()
          onClose(id)
        }}
        aria-label="Fechar notificação"
      >
        <X width="16" height="16" />
      </button>
    </div>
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

      <div className="toast-stack">
        {toasts.map((toast) => (
          <div key={toast.id} className="toast-stack__item">
            <Toast {...toast} onClose={removeToast} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

ToastProvider.propTypes = {
  children: PropTypes.node.isRequired
}
