import { useEffect } from 'react'
import PropTypes from 'prop-types'
import { AlertTriangle, ShieldCheck, Download, ShieldAlert } from 'lucide-react'
import './SettingsActionModals.css'

function SettingsDangerConfirmModal({ modal, onClose, isActionLoading }) {
  const isFinalStep = modal.variant === 'account-delete-final'
  const paragraphs =
    modal.message?.split('\n\n').filter(Boolean).map((line) => line.trim()) ?? []

  useEffect(() => {
    if (!modal.open) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isActionLoading) {
        e.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [modal.open, onClose, isActionLoading])

  return (
    <div
      className="settings-danger-scrim"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="settings-danger-title"
      aria-describedby="settings-danger-desc"
      onClick={isActionLoading ? undefined : onClose}
    >
      <div
        className={`settings-danger-dialog${isFinalStep ? ' settings-danger-dialog--final' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-danger-dialog__accent" aria-hidden="true" />

        {isFinalStep ? (
          <div className="settings-danger-dialog__banner" role="status">
            <ShieldAlert size={15} aria-hidden="true" />
            Última confirmação — não há volta
          </div>
        ) : null}

        <div className="settings-danger-dialog__hero">
          <div className="settings-danger-dialog__icon-ring">
            <AlertTriangle size={26} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h3 id="settings-danger-title" className="settings-danger-dialog__title">
            {modal.title}
          </h3>
          {!isFinalStep && modal.prompt ? (
            <p className="settings-danger-dialog__subtitle">{modal.prompt}</p>
          ) : null}
        </div>

        <div className="settings-danger-dialog__body">
          {modal.items?.length > 0 ? (
            <>
              <p id="settings-danger-desc" className="settings-danger-dialog__label">
                Será removido permanentemente
              </p>
              <ul className="settings-danger-checklist">
                {modal.items.map((item) => (
                  <li key={item} className="settings-danger-checklist__item">
                    <span className="settings-danger-checklist__mark" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div id="settings-danger-desc" className="settings-danger-dialog__message">
              {paragraphs.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
          )}

          {modal.tip ? (
            <div className="settings-danger-dialog__tip">
              <Download size={15} className="settings-danger-dialog__tip-icon" aria-hidden="true" />
              <p>{modal.tip}</p>
            </div>
          ) : null}
        </div>

        <div className="settings-danger-dialog__actions">
          {modal.showCancel && (
            <button
              type="button"
              className="settings-danger-btn settings-danger-btn--cancel"
              onClick={onClose}
              disabled={isActionLoading}
              autoFocus
            >
              {modal.cancelText}
            </button>
          )}
          <button
            type="button"
            className="settings-danger-btn settings-danger-btn--confirm"
            onClick={modal.onConfirm}
            disabled={isActionLoading}
          >
            {isActionLoading ? 'Processando...' : modal.confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

SettingsDangerConfirmModal.propTypes = {
  modal: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  isActionLoading: PropTypes.bool
}

export function SettingsConfirmModal({ modal, onClose, isActionLoading = false }) {
  if (!modal.open) return null

  if (modal.type === 'danger') {
    return (
      <SettingsDangerConfirmModal
        modal={modal}
        onClose={onClose}
        isActionLoading={isActionLoading}
      />
    )
  }

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div className={`settings-modal ${modal.type}`} onClick={(e) => e.stopPropagation()}>
        <div className="settings-modal-header">
          {modal.type === 'warning' && <AlertTriangle size={24} className="modal-icon warning" />}
          {modal.type === 'info' && <ShieldCheck size={24} className="modal-icon info" />}
          <h3>{modal.title}</h3>
        </div>
        <div className="settings-modal-body">
          {modal.message.split('\n').map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
        <div className="settings-modal-actions">
          {modal.showCancel && (
            <button className="btn-modal-cancel" onClick={onClose} disabled={isActionLoading}>
              {modal.cancelText}
            </button>
          )}
          <button
            className={`btn-modal-confirm ${modal.type}`}
            onClick={modal.onConfirm}
            disabled={isActionLoading}
            autoFocus
          >
            {isActionLoading ? 'Processando...' : modal.confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

SettingsConfirmModal.propTypes = {
  modal: PropTypes.shape({
    open: PropTypes.bool.isRequired,
    title: PropTypes.string,
    message: PropTypes.string,
    type: PropTypes.string,
    variant: PropTypes.string,
    items: PropTypes.arrayOf(PropTypes.string),
    tip: PropTypes.string,
    prompt: PropTypes.string,
    confirmText: PropTypes.string,
    cancelText: PropTypes.string,
    onConfirm: PropTypes.func,
    showCancel: PropTypes.bool
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  isActionLoading: PropTypes.bool
}

export function SettingsNotifyModal({ modal, onClose }) {
  if (!modal.open) return null

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div className={`settings-modal ${modal.type}`} onClick={(e) => e.stopPropagation()}>
        <div className="settings-modal-header">
          {modal.type === 'success' && <ShieldCheck size={24} className="modal-icon success" />}
          {modal.type === 'error' && <AlertTriangle size={24} className="modal-icon error" />}
          <h3>{modal.title}</h3>
        </div>
        <div className="settings-modal-body">
          {modal.message.split('\n').map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
        <div className="settings-modal-actions">
          <button className={`btn-modal-confirm ${modal.type}`} onClick={onClose} autoFocus>
            OK
          </button>
        </div>
      </div>
    </div>
  )
}

SettingsNotifyModal.propTypes = {
  modal: PropTypes.shape({
    open: PropTypes.bool.isRequired,
    title: PropTypes.string,
    message: PropTypes.string,
    type: PropTypes.string
  }).isRequired,
  onClose: PropTypes.func.isRequired
}
