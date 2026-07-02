/** @typedef {'negative' | 'neutral' | 'positive' | 'excellent'} PerformanceHealthTone */

/** Grade horizontal — sempre neutra, sem viés de cor da curva. */
export const PERFORMANCE_CHART_GRID_COLOR = 'rgba(161, 161, 170, 0.05)'

const CHART_COLORS = {
  negative: {
    line: '#f87171',
    fillTop: 'rgba(248, 113, 113, 0.12)',
    fillBottom: 'rgba(248, 113, 113, 0)',
    pointBorder: '#f87171'
  },
  neutral: {
    line: '#f59e0b',
    fillTop: 'rgba(245, 158, 11, 0.1)',
    fillBottom: 'rgba(245, 158, 11, 0)',
    pointBorder: '#f59e0b'
  },
  positive: {
    line: '#34d399',
    fillTop: 'rgba(52, 211, 153, 0.12)',
    fillBottom: 'rgba(52, 211, 153, 0)',
    pointBorder: '#34d399'
  },
  excellent: {
    line: '#3b82f6',
    fillTop: 'rgba(59, 130, 246, 0.12)',
    fillBottom: 'rgba(59, 130, 246, 0)',
    pointBorder: '#3b82f6'
  }
}

function lastFiniteValue(series) {
  if (!Array.isArray(series) || series.length === 0) return null
  const last = Number(series[series.length - 1])
  return Number.isFinite(last) ? last : null
}

function toneFromMagnitude(value, { neutralMax, excellentMin }) {
  if (value < 0) return 'negative'
  if (value === 0) return 'neutral'
  if (value >= excellentMin) return 'excellent'
  if (value > neutralMax) return 'positive'
  return 'neutral'
}

/**
 * Tom de saúde da curva de performance conforme o modo ativo (R$ ou R).
 * @param {object | null | undefined} stats
 * @param {'financial' | 'r'} chartMode
 * @returns {PerformanceHealthTone}
 */
export function getCurvePerformanceTone(stats, chartMode = 'financial') {
  if (!stats) return 'neutral'

  if (chartMode === 'r') {
    const totalR = lastFiniteValue(stats.equityCurveR?.data)
    if (totalR == null) return 'neutral'
    return toneFromMagnitude(totalR, { neutralMax: 1.5, excellentMin: 5 })
  }

  const net = Number(stats.netResult)
  if (!Number.isFinite(net)) return 'neutral'
  if (net < 0) return 'negative'
  if (net === 0) return 'neutral'

  const startCap = Number(stats.equityCurve?.data?.[0])
  if (Number.isFinite(startCap) && startCap > 0) {
    const retPct = net / startCap
    if (retPct >= 0.08) return 'excellent'
    if (retPct >= 0.015) return 'positive'
    return 'neutral'
  }

  if (net >= 5000) return 'excellent'
  if (net >= 500) return 'positive'
  return 'neutral'
}

/**
 * Paleta Chart.js alinhada ao tom de saúde.
 * @param {PerformanceHealthTone} tone
 */
export function getPerformanceHealthChartColors(tone) {
  return CHART_COLORS[tone] ?? CHART_COLORS.neutral
}
