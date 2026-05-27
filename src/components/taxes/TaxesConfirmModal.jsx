import PropTypes from 'prop-types'

export default function TaxesConfirmModal({ modal, onCancel }) {
  if (!modal.open) return null

  return (
    <div className="confirm-modal-overlay">
      <div className={`confirm-modal ${modal.type}`}>
        <div className="confirm-modal-header">
          <h3>{modal.title}</h3>
        </div>
        <div className="confirm-modal-body">
          <p style={{ whiteSpace: 'pre-line' }}>{modal.message}</p>
        </div>
        <div className="confirm-modal-actions">
          {modal.showCancel && (
            <button type="button" className="btn-modal-cancel" onClick={onCancel}>
              {modal.cancelText}
            </button>
          )}
          <button
            type="button"
            className={`btn-modal-confirm ${modal.type}`}
            onClick={modal.onConfirm}
          >
            {modal.confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

TaxesConfirmModal.propTypes = {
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
  onCancel: PropTypes.func.isRequired
}
