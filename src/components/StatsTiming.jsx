import { Fragment, useMemo } from 'react'
import PropTypes from 'prop-types'
import { Clock, Grid3x3 } from 'lucide-react'
import { formatCurrency, TIMING_INSIGHTS_DISPLAY_LIMIT } from '../utils/math/index'
import { INSIGHT_STRIP_TOOLTIPS } from '../utils/performanceTooltips'

const DAY_SHORT = {
  'Segunda-feira': 'Seg',
  'Terça-feira': 'Ter',
  'Quarta-feira': 'Qua',
  'Quinta-feira': 'Qui',
  'Sexta-feira': 'Sex'
}

function timingWinrateBarTone(percentage) {
  const pct = Number(percentage) || 0
  if (pct >= 55) return 'strong'
  if (pct >= 45) return 'mid'
  return 'weak'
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
        <span className="heatmap-legend__hint">
          Número = nº de trades · cor por expectativa em R.
        </span>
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
  const { statsByHour, statsByDayOfWeek, statsByDayHour } = stats ?? {}
  const timingInsights = stats?.insightsTiming

  const heatmapOccupiedCells = useMemo(
    () => countHeatmapOccupiedCells(statsByDayHour),
    [statsByDayHour]
  )
  /** Recolhido por padrão se o mapa ainda está claro — abre só com várias células preenchidas. */
  const heatmapDetailsOpenDefault = heatmapOccupiedCells >= 10

  if (!stats) return null



  return (
    <>
      {timingInsights && timingInsights.length > 0 && (
        <div
          className="stats-insights-strip stats-insights-strip--timing"
          role="region"
          aria-label="Insights de horário e dia versus média global do recorte"
        >
          <div className="stats-insights-strip__head">
            <div className="stats-insights-strip__title-row">
              <Clock className="stats-insights-strip__icon" size={18} strokeWidth={2} aria-hidden />
              <span className="stats-insights-strip__title">
                Insights de timing (vs média global do recorte)
              </span>
            </div>
            <span
              className="stats-insights-strip__hint"
              title={INSIGHT_STRIP_TOOLTIPS.timing(TIMING_INSIGHTS_DISPLAY_LIMIT)}
            >
              {`N≥6 · Δ≥0,12R · até ${TIMING_INSIGHTS_DISPLAY_LIMIT}`}
            </span>
          </div>
          <ul className="stats-insights-strip__list stats-insights-strip__list--timing">
            {timingInsights.map((item) => (
              <li
                key={item.id}
                className={`stats-insights-strip__item stats-insights-strip__item--timing stats-insights-strip__item--${item.severity}`}
                aria-label={item.text}
              >
                <div className="stats-insights-strip__timing-top">
                  <div className="stats-insights-strip__timing-labels">
                    <span className="stats-insights-strip__kind">{item.kindLabel}</span>
                    <span className="stats-insights-strip__segment" title={item.segmentName}>
                      {item.segmentName}
                    </span>
                  </div>
                  <span
                    className={`stats-insights-strip__sev stats-insights-strip__sev--${item.severity}`}
                  >
                    {item.severity === 'high' ? 'Prioridade' : 'Atenção'}
                  </span>
                </div>
                <div className="stats-insights-strip__metrics">
                  <span className="stats-insights-strip__metric">
                    <span className="stats-insights-strip__metric-key">Exp.</span>
                    <span className="stats-insights-strip__metric-val">
                      {item.expectancyFormatted}
                    </span>
                  </span>
                  <span className="stats-insights-strip__metric">
                    <span className="stats-insights-strip__metric-key">N</span>
                    <span className="stats-insights-strip__metric-val">{item.totalTrades}</span>
                  </span>
                  <span className="stats-insights-strip__metric">
                    <span className="stats-insights-strip__metric-key">vs média</span>
                    <span className="stats-insights-strip__metric-val">
                      {item.benchmarkFormatted}
                    </span>
                  </span>
                  <span className="stats-insights-strip__metric">
                    <span className="stats-insights-strip__metric-key">Δ</span>
                    <span className="stats-insights-strip__metric-val">{item.gapFormatted}</span>
                  </span>
                </div>
                <p className="stats-insights-strip__action">{item.actionLine}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="stats-timing-container">
        <details
          className="stats-timing-heatmap-details bento-card heatmap-card"
          {...(heatmapDetailsOpenDefault ? { open: true } : {})}
        >
          <summary className="stats-timing-heatmap-details__summary">
            <span className="stats-timing-heatmap-details__title-row">
              <Grid3x3
                className="stats-timing-heatmap-details__icon"
                size={18}
                strokeWidth={2}
                aria-hidden
              />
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
        severity: PropTypes.oneOf(['high', 'med']),
        kindLabel: PropTypes.string,
        segmentName: PropTypes.string,
        expectancyFormatted: PropTypes.string,
        benchmarkFormatted: PropTypes.string,
        totalTrades: PropTypes.number,
        gapFormatted: PropTypes.string,
        actionLine: PropTypes.string
      })
    )
  }).isRequired
}
