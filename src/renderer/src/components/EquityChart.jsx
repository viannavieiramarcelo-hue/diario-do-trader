import { useRef } from 'react'
import PropTypes from 'prop-types'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import EquityChartSkeleton from './EquityChartSkeleton'
import './EquityChart.css'

// Registrar componentes do Chart.js
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler)

/**
 * Componente de gráfico de curva de equity (patrimônio acumulado)
 *
 * @param {Object} props
 * @param {Array} props.labels - Labels do eixo X (datas)
 * @param {Array} props.data - Dados do equity (saldo acumulado)
 */
function EquityChart({
  labels,
  data,
  drawdownData,
  datasetLabel = 'Capital Acumulado',
  isLoading
}) {
  const chartRef = useRef(null)

  if (isLoading) {
    return <EquityChartSkeleton />
  }

  // Criar gradiente para a área sob a curva
  const createGradient = (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 400)
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.05)') // #3b82f6 (Blue 500) com 0.05 opacity
    gradient.addColorStop(0.95, 'rgba(59, 130, 246, 0)') // #3b82f6 com 0 opacity
    return gradient
  }

  const chartData = {
    labels,
    datasets: [
      {
        label: datasetLabel,
        data,
        borderColor: '#3b82f6', // Blue 500
        backgroundColor: (context) => {
          const { chart } = context
          const { ctx } = chart
          return createGradient(ctx)
        },
        borderWidth: 2,
        pointBackgroundColor: '#1d2026',
        pointBorderColor: '#3b82f6',
        pointRadius: 0,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4,
        order: 1 // Draw on top
      },
      {
        label: 'Drawdown',
        data: drawdownData, // Valores negativos
        borderColor: 'rgba(148, 163, 184, 0.3)', // Slate 400 with 30% opacity (70% transparent)
        backgroundColor: 'transparent',
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 0,
        fill: false,
        tension: 0.4,
        order: 2 // Draw behind
      }
    ]
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
        position: 'top',
        align: 'end',
        labels: {
          color: '#9ca3af', // Gray 400
          font: {
            size: 12,
            family: "'Inter', sans-serif"
          },
          boxWidth: 12,
          padding: 15,
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: '#181b20',
        titleColor: '#e5e7eb',
        bodyColor: '#9ca3af',
        borderColor: '#2a2f38',
        borderWidth: 1,
        padding: 12,
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || ''
            if (label) {
              label += ': '
            }
            if (context.parsed.y !== null) {
              // Verifica se é valor monetário ou R
              if (datasetLabel.includes('R')) {
                label += context.parsed.y.toFixed(2) + 'R'
              } else {
                label += new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL'
                }).format(context.parsed.y)
              }
            }
            return label
          }
        }
      }
    },
    scales: {
      x: {
        display: false // Hide X Axis
      },
      y: {
        beginAtZero: false, // Allow negative values for drawdown
        grid: {
          color: 'rgba(30, 41, 59, 0.4)', // #1e293b opacity 0.4
          drawBorder: false
        },
        ticks: {
          color: '#6b7280',
          font: {
            size: 11
          },
          callback: function (value) {
            if (datasetLabel.includes('R')) {
              return value.toFixed(1) + 'R'
            }
            return new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 0,
              maximumFractionDigits: 0
            }).format(value)
          }
        }
      }
    },
    interaction: {
      intersect: false,
      mode: 'index'
    }
  }

  return (
    <div className="equity-chart-wrapper">
      <Line ref={chartRef} data={chartData} options={options} />
    </div>
  )
}

EquityChart.propTypes = {
  labels: PropTypes.arrayOf(PropTypes.string).isRequired,
  data: PropTypes.arrayOf(PropTypes.number).isRequired,
  drawdownData: PropTypes.arrayOf(PropTypes.number).isRequired,
  datasetLabel: PropTypes.string,
  isLoading: PropTypes.bool
}

export default EquityChart
