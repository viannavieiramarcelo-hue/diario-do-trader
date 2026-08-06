/**
 * Modo drawdown (Fase 5): preferência suave + elegibilidade + diagnóstico O(1)
 * a partir do quantitativo já calculado (DD atual + streaks).
 *
 * Não altera limiares de coverage nem força preenchimento qualitativo.
 */

/** Dias mínimos em DD atual para sugerir o modo (mais cedo que o alerta de 7d). */
export const DRAWDOWN_MODE_ELIGIBLE_DAYS = 3

export const DRAWDOWN_MODE_PREF_KEY = 'drawdown_mode'

/**
 * @param {*} raw
 * @returns {boolean}
 */
export function parseDrawdownModePreference(raw) {
  if (raw === true || raw === 1 || raw === '1') return true
  if (typeof raw === 'string' && raw.toLowerCase() === 'true') return true
  return false
}

/**
 * Elegível para soft opt-in: em drawdown com duração mínima.
 *
 * @param {{ inDrawdown?: boolean, daysInCurrentDrawdown?: number|null, daysSinceValley?: number|null, currentDrawdown?: number }|null|undefined} dd
 * @returns {boolean}
 */
export function isDrawdownModeEligible(dd) {
  if (!dd?.inDrawdown) return false
  if (!(dd.currentDrawdown > 0)) return false
  const days = dd.daysInCurrentDrawdown ?? dd.daysSinceValley ?? 0
  return Number(days) >= DRAWDOWN_MODE_ELIGIBLE_DAYS
}

/**
 * Uma frase curta a partir do quantitativo — sem pedir narrativa.
 *
 * @param {{
 *   dd?: { inDrawdown?: boolean, daysInCurrentDrawdown?: number|null, daysSinceValley?: number|null, currentDrawdownPct?: number, currentDrawdown?: number },
 *   streaks?: { currentStreak?: { type?: string|null, length?: number }, expectedMaxLossStreak?: number, isNormal?: boolean }
 * }} [input]
 * @returns {string}
 */
export function buildDrawdownDiagnosis({ dd = null, streaks = null } = {}) {
  const days = dd?.daysInCurrentDrawdown ?? dd?.daysSinceValley ?? null
  const pct = Number(dd?.currentDrawdownPct)
  const streak = streaks?.currentStreak
  const lossStreak =
    streak?.type === 'loss' && Number(streak.length) > 0 ? Number(streak.length) : 0

  if (lossStreak >= 2) {
    const expected = Number(streaks?.expectedMaxLossStreak) || 0
    if (expected > 0 && lossStreak > expected) {
      return `Sequência de ${lossStreak} perdas acima do esperado (${expected}) — reduza tamanho e revise o processo.`
    }
    return `Sequência atual de ${lossStreak} perdas — priorize risco reduzido; narrativa pode esperar.`
  }

  if (dd?.inDrawdown && days != null && Number.isFinite(pct) && pct > 0) {
    const dayLabel = Number(days) === 1 ? '1 dia' : `${Number(days)} dias`
    return `${dayLabel} em drawdown (−${pct}%). Foque no processo; diário rico fica opcional.`
  }

  if (dd?.inDrawdown) {
    return 'Em drawdown. Complete o sinal em 10s só se ajudar — narrativa pode esperar.'
  }

  return 'Fora do drawdown. Pode desativar o modo quando quiser.'
}
