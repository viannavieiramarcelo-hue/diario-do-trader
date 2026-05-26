import PropTypes from 'prop-types'
import { EMOTIONAL_STATES } from '../utils/constants'
import './EmotionalStateChips.css'

/**
 * EmotionalStateChips
 *
 * Exibe os 5 estados emocionais como chips sempre visíveis (em vez de
 * esconder os emojis dentro de um <select>). Toggle: clicar de novo no
 * chip ativo desmarca.
 *
 * Estado emocional é o segundo dado mais relevante para análise
 * comportamental (depois do R-múltiplo) — esconder atrás de dropdown
 * derruba a taxa de preenchimento.
 */
export default function EmotionalStateChips({ value, onChange, name = 'estado_emocional' }) {
  const handleClick = (chipValue) => {
    const next = value === chipValue ? null : chipValue
    onChange({ target: { name, value: next } })
  }

  return (
    <div className="emotion-chips" role="radiogroup" aria-label="Estado emocional">
      {EMOTIONAL_STATES.map((state) => {
        const isActive = value === state.value
        return (
          <button
            key={state.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            data-state={state.value}
            className={`emotion-chip ${isActive ? 'is-active' : ''}`}
            onClick={() => handleClick(state.value)}
            title={state.value}
          >
            <span className="emotion-chip__emoji" aria-hidden="true">
              {state.emoji}
            </span>
            <span className="emotion-chip__label">{state.value}</span>
          </button>
        )
      })}
    </div>
  )
}

EmotionalStateChips.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  name: PropTypes.string
}
