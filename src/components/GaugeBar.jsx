import './GaugeBar.css'
import PropTypes from 'prop-types'

/**
 * Componente de Barra de Medidor (Gauge)
 * Usado para visualizar Risk of Ruin com cores baseadas em thresholds
 *
 * Verde: < 1% (Seguro)
 * Amarelo: 1-5% (Moderado/Alto)
 * Vermelho: > 5% (Crítico)
 */
function GaugeBar({ percentage }) {
  // Determina a cor baseada nos thresholds
  let barColor = 'var(--cor-success)' // Verde
  let widthPercent = percentage

  if (percentage >= 10) {
    barColor = 'var(--cor-danger)' // Vermelho
    widthPercent = 100 // Preenche completamente se crítico
  } else if (percentage >= 5) {
    barColor = '#ef4444' // Vermelho
    widthPercent = Math.min(percentage * 10, 100) // Escala para visualização
  } else if (percentage >= 1) {
    barColor = 'var(--cor-warning)' // Amarelo
    widthPercent = Math.min(percentage * 20, 100)
  } else {
    // Verde - escala proporcionalmente
    widthPercent = Math.max(percentage * 50, 2) // Mínimo de 2% para visibilidade
  }

  return (
    <div className="gauge-bar-container">
      <div className="gauge-bar-track">
        <div
          className="gauge-bar-fill"
          style={{
            width: `${widthPercent}%`,
            backgroundColor: barColor
          }}
        ></div>
      </div>
    </div>
  )
}

GaugeBar.propTypes = {
  percentage: PropTypes.number.isRequired
}

export default GaugeBar
