/**
 * Tons semânticos dos indicadores do painel Performance.
 * Paleta única de 4 níveis (alinhada à faixa hero: vermelho → âmbar → verde → azul).
 *
 * @typedef {'poor' | 'caution' | 'good' | 'excellent'} IndicatorTone
 * @typedef {'negative' | 'neutral' | 'positive' | 'excellent'} IndicatorsSystemHealth
 */

/** @returns {IndicatorTone} */
export function getProfitFactorTone(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 'caution'
  if (n < 1) return 'poor' // abaixo de 1,0: sistema perdedor (tooltip)
  if (n < 1.5) return 'caution' // edge frágil
  if (n < 2) return 'good'
  return 'excellent'
}

/** Expectativa líquida em R (após breakeven/custos). @returns {IndicatorTone} */
export function getExpectancyTone(netExpectancyR) {
  const n = Number(netExpectancyR)
  if (!Number.isFinite(n)) return 'caution'
  if (n < 0) return 'poor'
  if (n < 0.08) return 'caution' // edge fino após custos
  if (n < 0.25) return 'good'
  return 'excellent'
}

/** Aderência ao plano ou disciplina de stop (%). @returns {IndicatorTone} */
export function getDisciplineTone(percentage) {
  const n = Number(percentage)
  if (!Number.isFinite(n)) return 'caution'
  if (n < 50) return 'poor'
  if (n < 70) return 'caution'
  if (n < 90) return 'good'
  return 'excellent'
}

/** Risco de ruína (%) — quanto menor, melhor. @returns {IndicatorTone} */
export function getRiskOfRuinTone(percentage) {
  const n = Number(percentage)
  if (!Number.isFinite(n)) return 'caution'
  if (n > 10) return 'poor'
  if (n > 5) return 'caution'
  if (n > 1) return 'good'
  return 'excellent'
}

/** @param {IndicatorTone} tone */
export function toneToHealthScore(tone) {
  switch (tone) {
    case 'poor':
      return 0
    case 'caution':
      return 1
    case 'good':
      return 2
    case 'excellent':
      return 3
    default:
      return 1
  }
}

/**
 * Saúde agregada do card (gradiente radial), a partir das métricas liberadas.
 * @param {IndicatorTone[]} activeTones
 * @returns {IndicatorsSystemHealth}
 */
export function getIndicatorsSystemHealth(activeTones) {
  if (!activeTones.length) return 'neutral'
  const avg = activeTones.reduce((sum, tone) => sum + toneToHealthScore(tone), 0) / activeTones.length
  if (avg < 0.75) return 'negative'
  // 1.5 exato (ex.: caution + good) é sinal misto — não deve acender como positivo
  if (avg <= 1.5) return 'neutral'
  if (avg < 2.4) return 'positive'
  return 'excellent'
}
