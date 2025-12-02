import PropTypes from 'prop-types'
import './DonutChart.css'

/**
 * Componente de gráfico donut em CSS puro para visualização de win rate
 *
 * @param {Object} props
 * @param {number} props.percentage - Porcentagem de vitórias (0-100)
 * @param {number} props.wins - Quantidade de wins
 * @param {number} props.losses - Quantidade de losses
 * @param {number} props.total - Total de trades
 */
function DonutChart({ percentage }) {
  // Converte porcentagem em graus para o conic-gradient
  const winDegrees = (percentage / 100) * 360

  return (
    <div className="donut-chart-container">
      <div
        className="donut-chart"
        style={{
          background: `conic-gradient(
            var(--cor-primaria) 0deg ${winDegrees}deg,
            rgba(255, 255, 255, 0.1) ${winDegrees}deg 360deg
          )`
        }}
      >
        <div className="donut-hole">
          <span className="win-percent">{percentage}%</span>
        </div>
      </div>
    </div>
  )
}

DonutChart.propTypes = {
  percentage: PropTypes.number.isRequired
}

export default DonutChart
