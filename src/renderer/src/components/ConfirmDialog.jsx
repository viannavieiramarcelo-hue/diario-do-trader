import React from 'react'
import PropTypes from 'prop-types'
import * as Icons from './Icons'

/**
 * Componente genérico de diálogo de confirmação
 *
 * @component
 * @param {Object} props
 * @param {boolean} props.isOpen - Controla visibilidade do diálogo
 * @param {Function} props.onConfirm - Callback executado ao confirmar
 * @param {Function} props.onCancel - Callback executado ao cancelar
 * @param {string} props.title - Título do diálogo
 * @param {string} props.message - Mensagem de descrição
 * @param {string} [props.confirmText='Confirmar'] - Texto do botão de confirmação
 * @param {string} [props.cancelText='Cancelar'] - Texto do botão de cancelamento
 * @param {string} [props.variant='danger'] - Variante de cor: 'danger', 'warning', 'info'
 *
 * @example
 * <ConfirmDialog
 *   isOpen={showConfirm}
 *   onConfirm={handleDelete}
 *   onCancel={() => setShowConfirm(false)}
 *   title="Excluir Registro?"
 *   message="Esta ação é permanente e não pode ser desfeita."
 *   confirmText="Confirmar Exclusão"
 *   variant="danger"
 * />
 */
function ConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'danger'
}) {
  if (!isOpen) return null

  const getIcon = () => {
    switch (variant) {
      case 'warning':
        return <Icons.AlertTriangle />
      case 'info':
        return <Icons.Info />
      case 'danger':
      default:
        return <Icons.Trash />
    }
  }

  const getConfirmButtonClass = () => {
    return `confirm-modal-confirm confirm-modal-confirm--${variant}`
  }

  return (
    <div className="confirm-modal-overlay">
      <div className="confirm-modal-content">
        <div className="confirm-modal-icon">{getIcon()}</div>
        <h3 className="confirm-modal-title">{title}</h3>
        <p className="confirm-modal-description">{message}</p>
        <div className="confirm-modal-actions">
          <button onClick={onCancel} className="confirm-modal-cancel">
            {cancelText}
          </button>
          <button onClick={onConfirm} className={getConfirmButtonClass()}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

ConfirmDialog.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  message: PropTypes.string.isRequired,
  confirmText: PropTypes.string,
  cancelText: PropTypes.string,
  variant: PropTypes.oneOf(['danger', 'warning', 'info'])
}

export default React.memo(ConfirmDialog)
