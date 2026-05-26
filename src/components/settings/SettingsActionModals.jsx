import PropTypes from 'prop-types'
import { AlertTriangle, ShieldCheck } from 'lucide-react'

export function SettingsConfirmModal({
  modal,
  onClose,
  isActionLoading = false
}) {
  if (!modal.open) return null

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div
        className={`settings-modal ${modal.type}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-modal-header">
          {modal.type === 'danger' && (
            <AlertTriangle size={24} className="modal-icon danger" />
          )}
          {modal.type === 'warning' && (
            <AlertTriangle size={24} className="modal-icon warning" />
          )}
          {modal.type === 'info' && (
            <ShieldCheck size={24} className="modal-icon info" />
          )}
          <h3>{modal.title}</h3>
        </div>
        <div className="settings-modal-body">
          {modal.message.split('\n').map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
        <div className="settings-modal-actions">
          {modal.showCancel && (
            <button
              className="btn-modal-cancel"
              onClick={onClose}
              disabled={isActionLoading}
            >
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
      <div
        className={`settings-modal ${modal.type}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-modal-header">
          {modal.type === 'success' && (
            <ShieldCheck size={24} className="modal-icon success" />
          )}
          {modal.type === 'error' && (
            <AlertTriangle size={24} className="modal-icon error" />
          )}
          <h3>{modal.title}</h3>
        </div>
        <div className="settings-modal-body">
          {modal.message.split('\n').map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
        <div className="settings-modal-actions">
          <button
            className={`btn-modal-confirm ${modal.type}`}
            onClick={onClose}
            autoFocus
          >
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
