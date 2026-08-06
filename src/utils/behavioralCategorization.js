/**
 * Helpers para categorização comportamental (Performance / TradeModal / Diário).
 *
 * Dois níveis de completude do diário:
 * 1. Sinal comportamental — setup + contexto de mercado + emoção + seguiu o plano.
 *    É o “completo o suficiente” (caminho rápido / 10s). Alimenta métricas de Performance.
 * 2. Diário rico — narrativa, textos longos, print. Desejável; nunca cobrado.
 */

import { normalizeSeguiuPlanoToForm } from '@shared/trade/seguiuPlano.js'
import { getSetting, setSetting } from '../services/settingsClient'
import { unwrapSettingValue } from './settingsPreference'

export const CATEGORIZE_HINT_DISMISS_KEY = 'categorize_hint_dismissed_until'

/**
 * Campos do sinal comportamental — ordem usada no hint e no checklist do Diário.
 * @type {ReadonlyArray<{ key: string, label: string }>}
 */
export const BEHAVIORAL_FIELD_META = Object.freeze([
  { key: 'setup', label: 'setup' },
  {
    key: 'contexto_mercado',
    label: 'contexto de mercado (Tendência/Lateral/Abertura no painel esquerdo)'
  },
  { key: 'estado_emocional', label: 'estado emocional' },
  { key: 'seguiu_plano', label: 'seguiu o plano' }
])

/** @type {ReadonlyArray<string>} */
export const BEHAVIORAL_SIGNAL_KEYS = Object.freeze(BEHAVIORAL_FIELD_META.map((f) => f.key))

/**
 * Setup válido para sinal comportamental (não vazio e não o placeholder «Sem Setup»).
 * @param {unknown} value
 * @returns {boolean}
 */
export function hasSetupSignal(value) {
  if (value == null || value === '') return false
  const trimmed = String(value).trim()
  if (!trimmed) return false
  return trimmed.toLowerCase() !== 'sem setup'
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function hasTextSignal(value) {
  if (value == null || value === '') return false
  if (typeof value === 'string') return value.trim().length > 0
  return true
}

/**
 * Plano informado (Sim ou Não). `0` / `false` contam como preenchidos.
 * @param {unknown} value
 * @returns {boolean}
 */
export function hasPlanSignal(value) {
  return normalizeSeguiuPlanoToForm(value) !== null
}

/**
 * Campos do sinal comportamental ainda vazios.
 * @param {object} form
 * @returns {Array<{ key: string, label: string }>}
 */
export function getMissingBehavioralFields(form) {
  if (!form) return [...BEHAVIORAL_FIELD_META]

  const missing = []

  if (!hasSetupSignal(form.setup)) {
    missing.push(BEHAVIORAL_FIELD_META[0])
  }
  if (!hasTextSignal(form.contexto_mercado)) {
    missing.push(BEHAVIORAL_FIELD_META[1])
  }
  if (!hasTextSignal(form.estado_emocional)) {
    missing.push(BEHAVIORAL_FIELD_META[2])
  }
  if (!hasPlanSignal(form.seguiu_plano)) {
    missing.push(BEHAVIORAL_FIELD_META[3])
  }

  return missing
}

/**
 * Trade com sinal comportamental completo (os 4 campos do caminho rápido).
 * @param {object} trade
 * @returns {boolean}
 */
export function hasBehavioralSignal(trade) {
  return getMissingBehavioralFields(trade).length === 0
}

/**
 * Campos do diário rico (narrativa / textos / evidência visual).
 * Ausência NÃO marca o trade como incompleto no Diário.
 * @type {ReadonlyArray<string>}
 */
export const RICH_DIARY_FIELD_KEYS = Object.freeze([
  'narrativa_bruta',
  'contexto',
  'execucao',
  'aprendizado'
])

/**
 * Indica se há algum conteúdo de diário rico (textos longos ou imagem).
 * @param {object} trade
 * @returns {boolean}
 */
export function hasRichDiaryContent(trade) {
  if (!trade) return false
  if (trade.has_image) return true
  if (trade.path_imagem != null && String(trade.path_imagem).trim() !== '') return true
  return RICH_DIARY_FIELD_KEYS.some((key) => hasTextSignal(trade[key]))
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
