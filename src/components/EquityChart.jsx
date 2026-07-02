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
import { getPerformanceHealthChartColors, PERFORMANCE_CHART_GRID_COLOR } from '../utils/performanceHealth'
import EquityChartSkeleton from './EquityChartSkeleton'
import './EquityChart.css'

// Registrar componentes do Chart.js
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler)

const CURVE_MARKER_COLOR = '#94a3b8'
const CURVE_MARKER_BORDER_COLOR = '#1d2026'

/**
 * Identifica os pontos críticos da curva para anotar:
 *  - peakIdx: índice do maior valor antes do maior drawdown.
 *  - valleyIdx: índice do fundo do maior drawdown.
 *  - todayIdx: último ponto da série.
 */
function findCurveMarkers(data) {
  if (!Array.isArray(data) || data.length === 0) {
    return { peakIdx: -1, valleyIdx: -1, todayIdx: -1, maxDD: 0 }
  }

  let runningPeak = -Infinity
  let runningPeakIdx = -1
  let maxDD = 0
  let peakIdx = -1
  let valleyIdx = -1

  for (let i = 0; i < data.length; i++) {
    const v = data[i]
    if (v > runningPeak) {
      runningPeak = v
      runningPeakIdx = i
    }
    const dd = runningPeak - v
    if (dd > maxDD) {
      maxDD = dd
      peakIdx = runningPeakIdx
      valleyIdx = i
    }
  }

  return {
    peakIdx,
    valleyIdx,
    todayIdx: data.length - 1,
    maxDD
  }
}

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
  healthTone = 'neutral',
  isLoading
}) {
  const chartRef = useRef(null)
  const colors = getPerformanceHealthChartColors(healthTone)

  if (isLoading) {
    return <EquityChartSkeleton />
  }

  // P1.2 — Detecta pico, vale e ponto atual para destacar visualmente
  const markers = findCurveMarkers(data)
  const isCurrency = !datasetLabel.includes('R')

  const buildMarkerArray = (idx) => {
    if (idx < 0 || idx >= data.length) return null
    const arr = new Array(data.length).fill(null)
    arr[idx] = data[idx]
    return arr
  }

  const peakArr = buildMarkerArray(markers.peakIdx)
  const valleyArr = buildMarkerArray(markers.valleyIdx)
  // "Hoje" só faz sentido se for diferente do pico/vale (último ponto da série)
  const todayArr =
    markers.todayIdx >= 0 &&
    markers.todayIdx !== markers.peakIdx &&
    markers.todayIdx !== markers.valleyIdx
      ? buildMarkerArray(markers.todayIdx)
      : null

  const createGradient = (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 400)
    gradient.addColorStop(0, colors.fillTop)
    gradient.addColorStop(0.95, colors.fillBottom)
    return gradient
  }

  const datasets = [
    {
      label: datasetLabel,
      data,
      borderColor: colors.line,
      backgroundColor: (context) => {
        const { chart } = context
        const { ctx } = chart
        return createGradient(ctx)
      },
      borderWidth: 2,
      pointBackgroundColor: '#1d2026',
      pointBorderColor: colors.pointBorder,
      pointRadius: 0,
      pointHoverRadius: 6,
      fill: true,
      tension: 0.4,
      order: 1
    },
    {
      label: 'Drawdown',
      data: drawdownData,
      borderColor: 'rgba(148, 163, 184, 0.3)',
      backgroundColor: 'transparent',
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false,
      tension: 0.4,
      order: 2,
      yAxisID: 'y1'
    }
  ]

  // P1.2 — Markers (datasets de pontos isolados sobre a curva)
  if (peakArr) {
    datasets.push({
      label: 'Pico',
      data: peakArr,
      borderColor: 'transparent',
      backgroundColor: CURVE_MARKER_COLOR,
      pointBackgroundColor: CURVE_MARKER_COLOR,
      pointBorderColor: CURVE_MARKER_BORDER_COLOR,
      pointBorderWidth: 2,
      pointRadius: 6,
      pointHoverRadius: 8,
      pointStyle: 'circle',
      showLine: false,
      fill: false,
      order: 0
    })
  }
  if (valleyArr) {
    datasets.push({
      label: 'Vale (DD máx.)',
      data: valleyArr,
      borderColor: 'transparent',
      backgroundColor: CURVE_MARKER_COLOR,
      pointBackgroundColor: CURVE_MARKER_COLOR,
      pointBorderColor: CURVE_MARKER_BORDER_COLOR,
      pointBorderWidth: 2,
      pointRadius: 6,
      pointHoverRadius: 8,
      pointStyle: 'triangle',
      showLine: false,
      fill: false,
      order: 0
    })
  }
  if (todayArr) {
    datasets.push({
      label: 'Hoje',
      data: todayArr,
      borderColor: 'transparent',
      backgroundColor: CURVE_MARKER_COLOR,
      pointBackgroundColor: CURVE_MARKER_COLOR,
      pointBorderColor: CURVE_MARKER_BORDER_COLOR,
      pointBorderWidth: 2,
      pointRadius: 5,
      pointHoverRadius: 7,
      pointStyle: 'rectRot',
      showLine: false,
      fill: false,
      order: 0
    })
  }

  const chartData = { labels, datasets }

  const fmt = (v) =>
    isCurrency
      ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
      : `${v.toFixed(2)}R`

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: peakArr || valleyArr || todayArr ? true : false,
        position: 'top',
        align: 'end',
        labels: {
          color: '#9ca3af',
          font: {
            size: 11,
            family: "'Inter', sans-serif"
          },
          boxWidth: 8,
          boxHeight: 8,
          padding: 12,
          usePointStyle: true,
          // Mostra na legenda apenas os marcadores Pico/Vale/Hoje
          filter: (item) => ['Pico', 'Vale (DD máx.)', 'Hoje'].includes(item.text)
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
            // Suprime datasets sem valor neste índice (markers isolados em outros pontos)
            if (context.parsed.y == null) return null

            let label = context.dataset.label || ''
            if (label === 'Drawdown' && context.parsed.y === 0) return null

            if (label === 'Vale (DD máx.)') {
              const ddPct =
                markers.maxDD > 0 && data[markers.peakIdx]
                  ? ((markers.maxDD / data[markers.peakIdx]) * 100).toFixed(1)
                  : null
              return `Vale (DD máx.): ${fmt(context.parsed.y)}${
                ddPct != null ? `  ·  −${ddPct}% do pico` : ''
              }`
            }

            return `${label}: ${fmt(context.parsed.y)}`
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
          color: PERFORMANCE_CHART_GRID_COLOR,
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
      },
      y1: {
        display: false,
        beginAtZero: false
      }
    },
    interaction: {
      intersect: false,
      mode: 'index'
    }
  }

  return (
    <div className="equity-chart-wrapper" data-kpi-health={healthTone}>
      <Line ref={chartRef} data={chartData} options={options} />
    </div>
  )
}

EquityChart.propTypes = {
  labels: PropTypes.arrayOf(PropTypes.string).isRequired,
  data: PropTypes.arrayOf(PropTypes.number).isRequired,
  drawdownData: PropTypes.arrayOf(PropTypes.number).isRequired,
  datasetLabel: PropTypes.string,
  healthTone: PropTypes.oneOf(['negative', 'neutral', 'positive', 'excellent']),
  isLoading: PropTypes.bool
}

export default EquityChart
