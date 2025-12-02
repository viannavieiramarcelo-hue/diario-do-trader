import './MetricBadge.css'
import PropTypes from 'prop-types'

/**
 * Componente de Badge para classificações de métricas
 * Variants: success, warning, danger, neutral
 */
function MetricBadge({ label, variant = 'neutral' }) {
  return <div className={`metric-badge metric-badge-${variant}`}>{label}</div>
}

MetricBadge.propTypes = {
  label: PropTypes.string.isRequired,
  variant: PropTypes.oneOf(['success', 'warning', 'danger', 'neutral'])
}

export default MetricBadge
