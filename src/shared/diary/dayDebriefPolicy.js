/**
 * Política do debrief do dia (caminho O(1) vs N dissertações por trade).
 */

export const DAY_DEBRIEF_MAX_CHARS = 8000

export const DAY_DEBRIEF_PLACEHOLDER = `O que dominou o dia?
Qual trade te define hoje?
O que você repetiria — ou não?`

/**
 * @param {unknown} value
 * @returns {{ valid: boolean, sanitized: string|null, error?: string }}
 */
export function sanitizeDayDebriefNota(value) {
  if (value == null) {
    return { valid: true, sanitized: null }
  }
  if (typeof value !== 'string') {
    return { valid: false, sanitized: null, error: 'Nota do dia inválida.' }
  }
  const trimmed = value
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
  if (!trimmed) {
    return { valid: true, sanitized: null }
  }
  if (trimmed.length > DAY_DEBRIEF_MAX_CHARS) {
    return {
      valid: false,
      sanitized: null,
      error: `Nota do dia deve ter no máximo ${DAY_DEBRIEF_MAX_CHARS} caracteres.`
    }
  }
  return { valid: true, sanitized: trimmed }
}

/**
 * Prévia curta para o chip do Diário.
 * @param {string|null|undefined} nota
 * @param {number} [max=28]
 */
export function previewDayDebriefNota(nota, max = 28) {
  const text = String(nota || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return null
  if (text.length <= max) return text
  return `${text.slice(0, max - 1)}…`
}
