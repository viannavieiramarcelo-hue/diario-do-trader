/**
 * Helpers para categorização comportamental (Performance / TradeModal).
 */

import { getSetting, setSetting } from '../services/settingsClient'
import { unwrapSettingValue } from './settingsPreference'

export const CATEGORIZE_HINT_DISMISS_KEY = 'categorize_hint_dismissed_until'

export const BEHAVIORAL_FIELD_META = [
  {
    key: 'contexto_mercado',
    label: 'contexto de mercado (Tendência/Lateral/Abertura no painel esquerdo)'
  },
  { key: 'estado_emocional', label: 'estado emocional' },
  { key: 'nota_execucao', label: 'nota de execução' }
]

function hasBehavioralValue(value) {
  if (value == null || value === '') return false
  if (typeof value === 'string') return value.trim().length > 0
  return true
}

/**
 * @param {object} form
 * @returns {Array<{ key: string, label: string }>}
 */
export function getMissingBehavioralFields(form) {
  if (!form) return []
  const missing = []
  if (!hasBehavioralValue(form.contexto_mercado)) {
    missing.push(BEHAVIORAL_FIELD_META[0])
  }
  if (!hasBehavioralValue(form.estado_emocional)) {
    missing.push(BEHAVIORAL_FIELD_META[1])
  }
  if (form.nota_execucao == null || form.nota_execucao === '') {
    missing.push(BEHAVIORAL_FIELD_META[2])
  }
  return missing
}

/**
 * Trade fechado = tem preço de saída preenchido.
 * @param {object} form
 */
export function isTradeClosedForCategorization(form) {
  if (!form) return false
  const exit = form.preco_saida
  return exit !== null && exit !== undefined && exit !== ''
}

export async function isCategorizeHintDismissed() {
  try {
    const res = await getSetting(CATEGORIZE_HINT_DISMISS_KEY)
    const until = unwrapSettingValue(res)
    if (!until) return false
    return new Date(until).getTime() > Date.now()
  } catch {
    return false
  }
}

/**
 * @param {number} [days=7]
 */
export async function dismissCategorizeHintForDays(days = 7) {
  try {
    const until = new Date()
    until.setDate(until.getDate() + days)
    await setSetting(CATEGORIZE_HINT_DISMISS_KEY, until.toISOString())
  } catch {
    // preferência opcional — não bloqueia o save
  }
}
