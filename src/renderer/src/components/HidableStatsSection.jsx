import PropTypes from 'prop-types'
import { EyeOff } from 'lucide-react'
import './HidableStatsSection.css'

/**
 * Wrapper que adiciona um botão "ocultar" sobreposto ao canto superior direito
 * de uma seção da Página de Performance. Quando o usuário clica, chama `onHide`
 * com o `id` da seção.
 *
 * O wrapper preserva totalmente o layout interno — usa um overlay absoluto
 * dentro de um container `position: relative`.
 */
function HidableStatsSection({ id, label, onHide, children }) {
  return (
    <div className="hidable-stats-section">
      <button
        type="button"
        className="hidable-stats-section__hide-btn"
        onClick={() => onHide(id)}
        title={`Ocultar «${label}» da página`}
        aria-label={`Ocultar ${label}`}
      >
        <EyeOff size={13} aria-hidden />
      </button>
      {children}
    </div>
  )
}

HidableStatsSection.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  onHide: PropTypes.func.isRequired,
  children: PropTypes.node.isRequired
}

export default HidableStatsSection
