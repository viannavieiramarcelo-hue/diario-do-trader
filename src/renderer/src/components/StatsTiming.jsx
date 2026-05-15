import { Fragment, useMemo } from 'react'
import PropTypes from 'prop-types'
import { Clock, CalendarDays, Grid3x3 } from 'lucide-react'

const DAY_SHORT = {
  'Segunda-feira': 'Seg',
  'Terça-feira': 'Ter',
  'Quarta-feira': 'Qua',
  'Quinta-feira': 'Qui',
  'Sexta-feira': 'Sex'
}

function countHeatmapOccupiedCells(matrix) {
  if (!matrix?.cells) return 0
  let n = 0
  for (const row of matrix.cells) {
    if (!row) continue
    for (const c of row) {
      if (c && (c.totalTrades || 0) > 0) n += 1
    }
  }
  return n
}

/**
 * Gera background color para a célula do heatmap em função da expectativa em R.
 * Escala bipolar: vermelho ↔ neutro ↔ verde, normalizado pelo |max| ou 0.5R (fallback).
 */
function cellBackground(expectancy, bounds) {
  const scale = Math.max(Math.abs(bounds.minExpectancy), Math.abs(bounds.maxExpectancy), 0.5)
  const ratio = Math.max(-1, Math.min(1, expectancy / scale))
  const intensity = Math.min(0.55, Math.abs(ratio) * 0.55 + 0.08)
  if (ratio > 0) return `rgba(34, 197, 94, ${intensity.toFixed(2)})`
  if (ratio < 0) return `rgba(239, 68, 68, ${intensity.toFixed(2)})`
  return 'rgba(148, 163, 184, 0.08)'
}

function HeatmapDayHour({ matrix }) {
  if (!matrix || !matrix.cells || matrix.days.length === 0 || matrix.hours.length === 0) {
    return (
      <div className="no-data-timing">
        Nenhuma operação com data e hora completas. Preencha datetime de entrada nos trades para ver
        o heatmap dia × hora.
      </div>
    )
  }

  const { days, hours, cells, bounds } = matrix

  return (
    <div className="heatmap-wrapper">
      <div
        className="heatmap-grid"
        style={{
          gridTemplateColumns: `auto repeat(${hours.length}, minmax(36px, 1fr))`
        }}
      >
        {/* Linha de cabeçalho: vazio + horas */}
        <div className="heatmap-corner" aria-hidden />
        {hours.map((h) => (
          <div key={`h-${h}`} className="heatmap-col-header">
            {h.slice(0, 2)}h
          </div>
        ))}

        {/* Linhas por dia */}
        {days.map((day, di) => (
          <Fragment key={`row-${day}`}>
            <div className="heatmap-row-header">{DAY_SHORT[day] || day}</div>
            {hours.map((h, hi) => {
              const cell = cells[di][hi]
              if (!cell) {
                return (
                  <div
                    key={`${day}-${h}-empty`}
                    className="heatmap-cell heatmap-cell--empty"
                    aria-label={`${day} ${h}: sem trades`}
                  />
                )
              }
              const expSign = cell.expectancy > 0 ? '+' : ''
              const resSign = cell.result > 0 ? '+' : cell.result < 0 ? '−' : ''
              const tooltip = `${day} · ${h}\n${cell.totalTrades} trade(s) · WR ${cell.winRate}%\nExpectativa: ${expSign}${cell.expectancy}R\nResultado: ${resSign}R$ ${Math.abs(cell.result).toFixed(2)}`
              return (
                <div
                  key={`${day}-${h}`}
                  className={`heatmap-cell ${
                    cell.expectancy > 0
                      ? 'heatmap-cell--positive'
                      : cell.expectancy < 0
                        ? 'heatmap-cell--negative'
                        : ''
                  }`}
                  style={{ backgroundColor: cellBackground(cell.expectancy, bounds) }}
                  title={tooltip}
                  aria-label={tooltip}
                >
                  <span className="heatmap-cell__count">{cell.totalTrades}</span>
                  <span className="heatmap-cell__exp">
                    {expSign}
                    {cell.expectancy}R
                  </span>
                </div>
              )
            })}
          </Fragment>
        ))}
      </div>
      <div className="heatmap-legend">
        <span className="heatmap-legend__label">Expectativa em R:</span>
        <span className="heatmap-legend__item">
          <span className="heatmap-legend__swatch heatmap-legend__swatch--neg" /> Negativa
        </span>
        <span className="heatmap-legend__item">
          <span className="heatmap-legend__swatch heatmap-legend__swatch--zero" /> Neutra
        </span>
        <span className="heatmap-legend__item">
          <span className="heatmap-legend__swatch heatmap-legend__swatch--pos" /> Positiva
        </span>
        <span className="heatmap-legend__hint">Número = nº de trades · cor por expectativa em R.</span>
      </div>
    </div>
  )
}

HeatmapDayHour.propTypes = {
  matrix: PropTypes.shape({
    days: PropTypes.arrayOf(PropTypes.string),
    hours: PropTypes.arrayOf(PropTypes.string),
    cells: PropTypes.array,
    bounds: PropTypes.shape({
      minExpectancy: PropTypes.number,
      maxExpectancy: PropTypes.number
    })
  })
}

export default function StatsTiming({ stats }) {
  if (!stats) return null

  const { statsByHour, statsByDayOfWeek, statsByDayHour } = stats
  const timingInsights = stats.insightsTiming

  const heatmapOccupiedCells = useMemo(
    () => countHeatmapOccupiedCells(statsByDayHour),
    [statsByDayHour]
  )
  /** Recolhido por padrão se o mapa ainda está claro — abre só com várias células preenchidas. */
  const heatmapDetailsOpenDefault = heatmapOccupiedCells >= 10

  const renderTable = (data, title, icon) => {
    if (!data || data.length === 0) {
      return (
        <div className="stats-timing-card bento-card">
          <div className="bento-card-header">
            <span className="bento-card-title">
              {icon} {title}
            </span>
          </div>
          <div className="no-data-timing">
            Nenhuma linha neste recorte. Confira se a data e hora de entrada estão preenchidas e se
            o filtro de datas inclui operações fechadas.
          </div>
        </div>
      )
    }

    return (
      <div className="stats-timing-card bento-card">
        <div className="bento-card-header">
          <span className="bento-card-title">
            {icon} {title}
          </span>
        </div>
        <div className="table-responsive">
          <table className="stats-table">
            <thead>
              <tr>
                <th>Período</th>
                <th>Trades</th>
                <th>Win Rate</th>
                <th>Expec. (R)</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item, idx) => (
                <tr key={idx}>
                  <td className="font-medium">{item.name}</td>
                  <td>{item.totalTrades}</td>
                  <td className={item.winRate >= 50 ? 'text-success' : 'text-danger'}>
                    {item.winRate}%
                  </td>
                  <td className={item.expectancy > 0 ? 'text-success' : 'text-danger'}>
                    {item.expectancy > 0 ? '+' : ''}
                    {item.expectancy}R
                  </td>
                  <td
                    className={
                      item.result > 0 ? 'text-success' : item.result < 0 ? 'text-danger' : ''
                    }
                  >
                    {item.result > 0 ? '+' : ''}R$ {item.result.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <>
      {timingInsights && timingInsights.length > 0 && (
        <div
          className="stats-insights-strip stats-insights-strip--timing"
          role="region"
          aria-label="Insights de horário e dia"
        >
          <div className="stats-insights-strip__head">
            <span className="stats-insights-strip__title">Insights de timing vs média global</span>
            <span
              className="stats-insights-strip__hint"
              title="Faixas de horário ou dia com pelo menos 6 trades e expectativa em R pelo menos 0,12R abaixo da média global do recorte. Use na revisão semanal para ajustar janela de operação."
            >
              N≥6 · Δ≥0,12R
            </span>
          </div>
          <ul className="stats-insights-strip__list">
            {timingInsights.map((item) => (
              <li
                key={item.id}
                className={`stats-insights-strip__item stats-insights-strip__item--${item.severity}`}
              >
                {item.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="stats-timing-container">
        <details
          className="stats-timing-heatmap-details bento-card heatmap-card"
          defaultOpen={heatmapDetailsOpenDefault}
        >
          <summary className="stats-timing-heatmap-details__summary">
            <span className="stats-timing-heatmap-details__title-row">
              <Grid3x3 size={16} aria-hidden />
              Heatmap Dia × Hora
            </span>
            <span className="stats-timing-heatmap-details__hint">
              {heatmapOccupiedCells > 0
                ? `${heatmapOccupiedCells} segmento(s) com volume · abrir ou ocultar mapa`
                : 'Expandir quando houver data e hora de entrada nos trades'}
            </span>
          </summary>
          <div className="stats-timing-heatmap-details__body">
            <HeatmapDayHour matrix={statsByDayHour} />
          </div>
        </details>

        {/* Tabelas detalhadas em accordion (mantém a referência sem ruído visual) */}
        <details className="stats-timing-details">
          <summary className="stats-timing-details__summary">Ver tabelas detalhadas</summary>
          <div className="stats-timing-row">
            {renderTable(statsByHour, 'Performance por Horário', <Clock size={16} />)}
            {renderTable(
              statsByDayOfWeek,
              'Performance por Dia da Semana',
              <CalendarDays size={16} />
            )}
          </div>
        </details>
      </div>
    </>
  )
}

StatsTiming.propTypes = {
  stats: PropTypes.shape({
    statsByHour: PropTypes.array,
    statsByDayOfWeek: PropTypes.array,
    statsByDayHour: PropTypes.shape({
      days: PropTypes.arrayOf(PropTypes.string),
      hours: PropTypes.arrayOf(PropTypes.string),
      cells: PropTypes.array,
      bounds: PropTypes.shape({
        minExpectancy: PropTypes.number,
        maxExpectancy: PropTypes.number
      })
    }),
    insightsTiming: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.string.isRequired,
        text: PropTypes.string.isRequired,
        severity: PropTypes.oneOf(['high', 'med'])
      })
    )
  }).isRequired
}
