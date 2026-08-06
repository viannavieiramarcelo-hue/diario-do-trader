import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import { Tag, Info } from 'lucide-react'
import './CategorizeTradeHintDialog.css'

const FIELD_CHIP_LABELS = {
  setup: 'Setup',
  contexto_mercado: 'Contexto de mercado',
  estado_emocional: 'Estado emocional',
  seguiu_plano: 'Seguiu o plano'
}

/**
 * Lembrete não bloqueante ao salvar trade fechado sem categorias comportamentais.
 */
function CategorizeTradeHintDialog({ isOpen, missingFields, onFill, onSaveAnyway, onCancel }) {
  const [dismissWeek, setDismissWeek] = useState(false)

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setDismissWeek(false)
        onCancel()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onCancel])

  if (!isOpen || !missingFields?.length) return null

  const showContextNote = missingFields.some((f) => f.key === 'contexto_mercado')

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
      className="categorize-hint-stage"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="categorize-hint-title"
      aria-describedby="categorize-hint-desc"
      onClick={handleCancel}
    >
      <div className="categorize-hint-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="categorize-hint-dialog__accent" aria-hidden="true" />

        <div className="categorize-hint-dialog__hero">
          <div className="categorize-hint-dialog__icon-ring">
            <Tag size={24} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h3 id="categorize-hint-title" className="categorize-hint-dialog__title">
            Completar categorização?
          </h3>
          <p className="categorize-hint-dialog__subtitle">
            Trade fechado — faltam dados para análise comportamental na Performance.
          </p>
        </div>

        <div className="categorize-hint-dialog__body">
          <p id="categorize-hint-desc" className="categorize-hint-dialog__label">
            Campos pendentes
          </p>
          <ul className="categorize-hint-checklist">
            {missingFields.map((field) => (
              <li key={field.key} className="categorize-hint-checklist__item">
                <span className="categorize-hint-checklist__mark" aria-hidden="true" />
                <span>{FIELD_CHIP_LABELS[field.key] || field.label}</span>
              </li>
            ))}
          </ul>

          {showContextNote ? (
            <div className="categorize-hint-dialog__tip">
              <Info size={15} className="categorize-hint-dialog__tip-icon" aria-hidden="true" />
              <p>
                «Contexto de mercado» fica no <strong>painel esquerdo</strong> (Tendência Alta,
                Lateral, etc.) — não confundir com «Contexto &amp; Gatilho» do diário à direita.
              </p>
            </div>
          ) : null}
        </div>

        <div className="categorize-hint-dialog__footer">
          <label className="categorize-hint-dismiss">
            <input
              type="checkbox"
              checked={dismissWeek}
              onChange={(e) => setDismissWeek(e.target.checked)}
            />
            Não lembrar por 7 dias
          </label>

          <div className="categorize-hint-dialog__actions">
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
              autoFocus
            >
              Preencher agora
            </button>
          </div>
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
