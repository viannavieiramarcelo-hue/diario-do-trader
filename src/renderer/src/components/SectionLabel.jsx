import './SectionLabel.css'
import PropTypes from 'prop-types'

/**
 * Componente de Label de Seção com linha horizontal decorativa
 * Usado para separar visualmente diferentes seções de métricas
 */
function SectionLabel({ label }) {
  return (
    <div className="section-label">
      <span className="section-label-text">{label}</span>
      <div className="section-label-line"></div>
    </div>
  )
}

SectionLabel.propTypes = {
  label: PropTypes.string.isRequired
}

export default SectionLabel
