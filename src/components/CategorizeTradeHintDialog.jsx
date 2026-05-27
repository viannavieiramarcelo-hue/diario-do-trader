import { useState } from 'react'
import PropTypes from 'prop-types'
import { Tag } from 'lucide-react'
import './CategorizeTradeHintDialog.css'

/**
 * Lembrete não bloqueante ao salvar trade fechado sem categorias comportamentais.
 */
function CategorizeTradeHintDialog({ isOpen, missingFields, onFill, onSaveAnyway, onCancel }) {
  const [dismissWeek, setDismissWeek] = useState(false)

  if (!isOpen || !missingFields?.length) return null

  const labels = missingFields.map((f) => f.label).join(', ')

  const handleSave = () => {
    onSaveAnyway(dismissWeek)
    setDismissWeek(false)
  }

  const handleFill = () => {
    setDismissWeek(false)
    onFill()
  }

  const handleCancel = () => {
    setDismissWeek(false)
    onCancel()
  }

  return (
    <div
      className="categorize-hint-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="categorize-hint-title"
    >
      <div className="categorize-hint-content">
        <div className="categorize-hint-icon" aria-hidden>
          <Tag size={28} />
        </div>
        <h3 id="categorize-hint-title" className="categorize-hint-title">
          Completar categorização?
        </h3>
        <p className="categorize-hint-description">
          Este trade está fechado, mas faltam: <strong>{labels}</strong>. Sem isso, os insights
          comportamentais na página Performance ficam limitados.
        </p>
        {missingFields.some((f) => f.key === 'contexto_mercado') ? (
          <p className="categorize-hint-note">
            «Contexto de Mercado» é o menu no painel esquerdo (Tendência Alta, Lateral, etc.) — não
            é o texto «Contexto & Gatilho» do diário à direita.
          </p>
        ) : null}
        <label className="categorize-hint-dismiss">
          <input
            type="checkbox"
            checked={dismissWeek}
            onChange={(e) => setDismissWeek(e.target.checked)}
          />
          Não lembrar por 7 dias
        </label>
        <div className="categorize-hint-actions">
          <button
            type="button"
            className="categorize-hint-btn categorize-hint-btn--ghost"
            onClick={handleCancel}
          >
            Voltar
          </button>
          <button
            type="button"
            className="categorize-hint-btn categorize-hint-btn--secondary"
            onClick={handleSave}
          >
            Salvar assim mesmo
          </button>
          <button
            type="button"
            className="categorize-hint-btn categorize-hint-btn--primary"
            onClick={handleFill}
          >
            Preencher agora
          </button>
        </div>
      </div>
    </div>
  )
}

CategorizeTradeHintDialog.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  missingFields: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired
    })
  ),
  onFill: PropTypes.func.isRequired,
  onSaveAnyway: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired
}

export default CategorizeTradeHintDialog
