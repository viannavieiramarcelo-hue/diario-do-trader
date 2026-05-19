/**
 * Helpers para categorização comportamental (Performance / TradeModal).
 */

export const CATEGORIZE_HINT_DISMISS_KEY = 'categorize_hint_dismissed_until'

export const BEHAVIORAL_FIELD_META = [
  { key: 'contexto_mercado', label: 'contexto de mercado' },
  { key: 'estado_emocional', label: 'estado emocional' },
  { key: 'nota_execucao', label: 'nota de execução' }
]

/**
 * @param {object} form
 * @returns {Array<{ key: string, label: string }>}
 */
export function getMissingBehavioralFields(form) {
  if (!form) return []
  const missing = []
  if (!form.contexto_mercado) {
    missing.push(BEHAVIORAL_FIELD_META[0])
  }
  if (!form.estado_emocional) {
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

function getSettingsApi() {
  if (typeof window === 'undefined') return null
  return window.api?.settings ?? null
}

/**
 * @returns {Promise<boolean>}
 */
export async function isCategorizeHintDismissed() {
  try {
    const settings = getSettingsApi()
    if (!settings?.get) return false
    const res = await settings.get(CATEGORIZE_HINT_DISMISS_KEY)
    const until = res?.data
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
    const settings = getSettingsApi()
    if (!settings?.set) return
    const until = new Date()
    until.setDate(until.getDate() + days)
    await settings.set(CATEGORIZE_HINT_DISMISS_KEY, until.toISOString())
  } catch {
    // preferência opcional — não bloqueia o save
  }
}
