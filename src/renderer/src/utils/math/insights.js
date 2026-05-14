/**
 * Insights estatísticos curtos para Performance (comportamento e timing).
 * Compara expectativa em R de cada segmento à média global do mesmo recorte.
 */

import { roundFloat } from './core'

const BEHAVIORAL_MIN_N = 8
const TIMING_MIN_N = 6
const DELTA_R = 0.12
const SKIP_LABEL = 'Não Informado'

function fmtR(v) {
  if (v == null || Number.isNaN(v)) return '—'
  const rounded = roundFloat(v, 2)
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${rounded}R`
}

/**
 * @param {object} stats — objeto retornado por useStatsData (parcial)
 * @returns {Array<{ id: string, category: string, text: string, severity: 'high'|'med' }>}
 */
export function buildBehavioralInsights(stats) {
  if (!stats?.expectancyR) return []
  const bench = typeof stats.expectancyR.value === 'number' ? stats.expectancyR.value : 0
  const rows = []

  const sections = [
    { category: 'Contexto', data: stats.statsByContextoMercado },
    { category: 'Emoção', data: stats.statsByEstadoEmocional },
    { category: 'Nota de execução', data: stats.statsByNotaExecucao }
  ]

  for (const { category, data } of sections) {
    if (!Array.isArray(data)) continue
    for (const row of data) {
      if (!row || row.name === SKIP_LABEL || row.totalTrades < BEHAVIORAL_MIN_N) continue
      const gap = bench - row.expectancy
      if (gap < DELTA_R) continue
      rows.push({
        id: `bh-${category}-${row.name}`.replace(/\s+/g, '-'),
        category,
        severity: row.expectancy < 0 ? 'high' : 'med',
        score: gap * Math.sqrt(row.totalTrades),
        text: `«${row.name}» (${category}): expectativa ${fmtR(row.expectancy)} em ${row.totalTrades} trades vs média global ${fmtR(bench)} (≈${roundFloat(gap, 2)}R abaixo). Na revisão semanal, revise regra de entrada ou reduza exposição até o edge se estabilizar.`
      })
    }
  }

  rows.sort((a, b) => b.score - a.score)
  return rows.slice(0, 5).map(({ id, category, text, severity }) => ({ id, category, text, severity }))
}

/**
 * @param {object} stats
 * @returns {Array<{ id: string, category: string, text: string, severity: 'high'|'med' }>}
 */
export function buildTimingInsights(stats) {
  if (!stats?.expectancyR) return []
  const bench = typeof stats.expectancyR.value === 'number' ? stats.expectancyR.value : 0
  const rows = []

  const pushFrom = (data, kindLabel) => {
    if (!Array.isArray(data)) return
    for (const row of data) {
      if (!row || row.totalTrades < TIMING_MIN_N) continue
      const gap = bench - row.expectancy
      if (gap < DELTA_R) continue
      rows.push({
        id: `tm-${kindLabel}-${row.name}`.replace(/\s+/g, '-'),
        category: kindLabel,
        severity: row.expectancy < 0 ? 'high' : 'med',
        score: gap * Math.sqrt(row.totalTrades),
        text: `${kindLabel} «${row.name}»: expectativa ${fmtR(row.expectancy)} (${row.totalTrades} trades) vs global ${fmtR(bench)}. Avalie rotina ou filtro de horário na revisão semanal antes de aumentar tamanho.`
      })
    }
  }

  pushFrom(stats.statsByHour, 'Horário')
  pushFrom(stats.statsByDayOfWeek, 'Dia da semana')

  rows.sort((a, b) => b.score - a.score)
  return rows.slice(0, 4).map(({ id, category, text, severity }) => ({ id, category, text, severity }))
}
