import { useState } from 'react'

const INITIAL_CONFIRM = {
  open: false,
  title: '',
  message: '',
  type: 'info',
  confirmText: 'Confirmar',
  cancelText: 'Cancelar',
  onConfirm: null,
  showCancel: true
}

const INITIAL_NOTIFY = {
  open: false,
  title: '',
  message: '',
  type: 'success'
}

/**
 * Modais de confirmação e notificação usados em ações destrutivas (ex.: backup desktop).
 */
export function useSettingsActionModals() {
  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM)
  const [notifyModal, setNotifyModal] = useState(INITIAL_NOTIFY)

  const showNotification = (title, message, type = 'success') => {
    setNotifyModal({ open: true, title, message, type })
  }

  const closeNotifyModal = () => {
    setNotifyModal((prev) => ({ ...prev, open: false }))
  }

  const showConfirmation = (config) => {
    return new Promise((resolve) => {
      setConfirmModal({
        open: true,
        title: config.title || 'Confirmar',
        message: config.message || '',
        type: config.type || 'warning',
        confirmText: config.confirmText || 'Confirmar',
        cancelText: config.cancelText || 'Cancelar',
        showCancel: config.showCancel !== false,
        onConfirm: () => {
          setConfirmModal((prev) => ({ ...prev, open: false }))
          resolve(true)
        }
      })
    })
  }

  const closeConfirmModal = () => {
    setConfirmModal((prev) => ({ ...prev, open: false }))
  }

  return {
    confirmModal,
    notifyModal,
    showNotification,
    showConfirmation,
    closeConfirmModal,
    closeNotifyModal
  }
}
