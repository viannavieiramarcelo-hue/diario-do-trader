import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { formatCurrency } from '../utils/math/index'
import { PERFORMANCE_CHART_GRID_COLOR } from '../utils/performanceHealth'
import './StatsTimingChart.css'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const POSITIVE_BAR = 'rgba(52, 211, 153, 0.85)'
const NEGATIVE_BAR = 'rgba(248, 113, 113, 0.85)'
const NEUTRAL_BAR = 'rgba(148, 163, 184, 0.55)'

const DAY_SHORT = {
  'Segunda-feira': 'Seg',
  'Terça-feira': 'Ter',
  'Quarta-feira': 'Qua',
  'Quinta-feira': 'Qui',
  'Sexta-feira': 'Sex'
}

function barColor(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n === 0) return NEUTRAL_BAR
  return n > 0 ? POSITIVE_BAR : NEGATIVE_BAR
}

/**
 * Resultado líquido por hora do dia ou dia da semana.
 */
function StatsTimingChart({ stats }) {
  const [mode, setMode] = useState('hour') // 'hour' | 'day'

  const rows = useMemo(() => {
    if (mode === 'day') {
      return Array.isArray(stats?.statsByDayOfWeek) ? stats.statsByDayOfWeek : []
    }
    return Array.isArray(stats?.statsByHour) ? stats.statsByHour : []
  }, [mode, stats?.statsByDayOfWeek, stats?.statsByHour])

  const chartData = useMemo(() => {
    const labels = rows.map((row) =>
      mode === 'day' ? DAY_SHORT[row.name] || row.name : row.name
    )
    const values = rows.map((row) => Number(row.result) || 0)

    return {
      labels,
      datasets: [
        {
          label: 'Resultado líquido',
          data: values,
          backgroundColor: values.map(barColor),
          borderRadius: 6,
          maxBarThickness: mode === 'day' ? 48 : 28
        }
      ]
    }
  }, [mode, rows])

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#181b20',
          titleColor: '#e5e7eb',
          bodyColor: '#9ca3af',
          borderColor: '#2a2f38',
          borderWidth: 1,
          padding: 12,
          callbacks: {
            title: (items) => {
              const idx = items?.[0]?.dataIndex
              if (idx == null || !rows[idx]) return ''
              return rows[idx].name
            },
            label: (ctx) => {
              const row = rows[ctx.dataIndex]
              const result = formatCurrency(ctx.parsed.y)
              const n = row?.totalTrades ?? 0
              return [`Resultado: ${result}`, `Trades: ${n}`]
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#6b7280',
            font: { size: 11 },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: mode === 'hour' ? 12 : 7
          }
        },
        y: {
          grid: {
            color: PERFORMANCE_CHART_GRID_COLOR,
            drawBorder: false
          },
          ticks: {
            color: '#6b7280',
            font: { size: 11 },
            callback: (value) =>
              new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              }).format(value)
          }
        }
      }
    }),
    [mode, rows]
  )

  if (!stats) return null

  const title =
    mode === 'hour' ? 'Resultado por Hora do Dia' : 'Resultado por Dia da Semana'

  return (
    <div className="bento-card stats-timing">
      <div className="bento-card-header">
        <span className="bento-card-title">{title}</span>
        <div
          className="chart-mode-segment stats-timing__toggle"
          role="tablist"
          aria-label="Agregação do resultado por período"
        >
          <span className="chart-mode-segment__slider" data-mode={mode} aria-hidden />
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'hour'}
            className={`chart-mode-segment__btn ${mode === 'hour' ? 'is-active' : ''}`}
            onClick={() => setMode('hour')}
          >
            Hora
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'day'}
            className={`chart-mode-segment__btn ${mode === 'day' ? 'is-active' : ''}`}
            onClick={() => setMode('day')}
          >
            Dia
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="stats-timing__empty" role="status">
          Sem trades com data de entrada neste recorte para montar o gráfico.
        </div>
      ) : (
        <div className="stats-timing__chart">
          <Bar data={chartData} options={options} />
        </div>
      )}
    </div>
  )
}

StatsTimingChart.propTypes = {
  stats: PropTypes.shape({
    statsByHour: PropTypes.arrayOf(
      PropTypes.shape({
        name: PropTypes.string,
        result: PropTypes.number,
        totalTrades: PropTypes.number
      })
    ),
    statsByDayOfWeek: PropTypes.arrayOf(
      PropTypes.shape({
        name: PropTypes.string,
        result: PropTypes.number,
        totalTrades: PropTypes.number
      })
    )
  })
}

export default StatsTimingChart
