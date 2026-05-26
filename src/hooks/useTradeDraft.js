/**
 * useTradeDraft
 *
 * Persiste o formulário de trade no localStorage com debounce, permitindo
 * recuperar rascunhos quando o modal é fechado por acidente (Esc, clique fora,
 * recarregar a janela). Não persiste mídias em base64 para evitar estourar
 * o limite de armazenamento.
 */

import { useEffect, useRef } from 'react'

const DRAFT_PREFIX = 'tradeDraft:'

const isBase64DataUrl = (value) => typeof value === 'string' && value.startsWith('data:')

const buildKey = (editId) => `${DRAFT_PREFIX}${editId || 'new'}`

/**
 * Remove mídias base64 (podem chegar a 50MB e estouram localStorage).
 * Preserva paths persistidos (não-base64) para edição posterior.
 */
const sanitizeFormForDraft = (form) => {
  const copy = { ...form }
  if (isBase64DataUrl(copy.path_imagem)) copy.path_imagem = null
  if (isBase64DataUrl(copy.path_video)) copy.path_video = null
  return copy
}

/**
 * Verifica se o rascunho tem algum conteúdo significativo (evita banner
 * de recuperação para um formulário praticamente vazio).
 */
const isMeaningfulDraft = (form) => {
  if (!form) return false
  const fields = [
    'ativo',
    'preco_entrada',
    'preco_saida',
    'preco_stop',
    'preco_alvo',
    'setup',
    'contexto',
    'execucao',
    'aprendizado',
    'narrativa_bruta'
  ]
  return fields.some((field) => {
    const v = form[field]
    if (v == null) return false
    if (typeof v === 'string') return v.trim().length > 0
    return Boolean(v)
  })
}

export function readTradeDraft(editId) {
  try {
    const raw = localStorage.getItem(buildKey(editId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !parsed.form) return null
    if (!isMeaningfulDraft(parsed.form)) return null
    return parsed
  } catch {
    return null
  }
}

export function clearTradeDraft(editId) {
  try {
    localStorage.removeItem(buildKey(editId))
  } catch {
    // ignore
  }
}

/**
 * Persiste o `form` em localStorage com debounce.
 *
 * @param {object} params
 * @param {object} params.form - estado atual do formulário
 * @param {boolean} params.isOpen - modal aberto?
 * @param {string|number|null} params.editId - id do trade em edição (ou null para novo)
 * @param {boolean} [params.enabled=true] - permite desabilitar (ex.: durante sucesso)
 * @param {number} [params.debounceMs=1000]
 */
export function useTradeDraft({ form, isOpen, editId, enabled = true, debounceMs = 1000 }) {
  const timerRef = useRef(null)
  // Pula a primeira gravação após abrir (é apenas a hidratação inicial,
  // não uma mudança real do usuário).
  const skipNextRef = useRef(true)

  useEffect(() => {
    if (!isOpen) {
      skipNextRef.current = true
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !enabled) return undefined
    if (skipNextRef.current) {
      skipNextRef.current = false
      return undefined
    }

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      try {
        if (!isMeaningfulDraft(form)) {
          localStorage.removeItem(buildKey(editId))
          return
        }
        const payload = {
          savedAt: new Date().toISOString(),
          form: sanitizeFormForDraft(form)
        }
        localStorage.setItem(buildKey(editId), JSON.stringify(payload))
      } catch {
        // localStorage cheio ou bloqueado — silencia
      }
    }, debounceMs)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [form, isOpen, editId, enabled, debounceMs])

  return {
    clearDraft: () => clearTradeDraft(editId)
  }
}
