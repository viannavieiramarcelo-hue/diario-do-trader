import { useState } from 'react'

const INITIAL_CONFIRM = {
  open: false,
  title: '',
  message: '',
  type: 'info',
  variant: null,
  items: null,
  tip: null,
  prompt: null,
  confirmText: 'Confirmar',
  cancelText: 'Cancelar',
  onConfirm: null,
  onCancel: null,
  showCancel: true
}

const INITIAL_NOTIFY = {
  open: false,
  title: '',
  message: '',
  type: 'success'
}

/**
 * Modais de confirmação e notificação usados em ações destrutivas (ex.: exportar dados, excluir conta).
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
      const finish = (result) => {
        setConfirmModal((prev) => ({ ...prev, open: false }))
        resolve(result)
      }

      setConfirmModal({
        open: true,
        title: config.title || 'Confirmar',
        message: config.message || '',
        type: config.type || 'warning',
        variant: config.variant ?? null,
        items: config.items ?? null,
        tip: config.tip ?? null,
        prompt: config.prompt ?? null,
        confirmText: config.confirmText || 'Confirmar',
        cancelText: config.cancelText || 'Cancelar',
        showCancel: config.showCancel !== false,
        onConfirm: () => finish(true),
        onCancel: () => finish(false)
      })
    })
  }

  const closeConfirmModal = () => {
    setConfirmModal((prev) => {
      if (prev.open && typeof prev.onCancel === 'function') {
        prev.onCancel()
        return { ...prev, open: false }
      }
      return { ...prev, open: false }
    })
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
