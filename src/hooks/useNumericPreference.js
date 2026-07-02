import { useEffect, useState } from 'react'

/**
 * Controla um input numérico de preferência que salva ao perder o foco (blur).
 * Elimina estados de "salvo" duplicados e botões redundantes.
 *
 * @param {Object}   params
 * @param {number}   params.value  Valor persistido atual.
 * @param {Function} params.onSave Chamado apenas quando o valor muda (recebe o número saneado).
 * @param {number}   [params.min]  Mínimo permitido (padrão 0).
 * @param {number}   [params.max]  Máximo permitido (padrão Infinity).
 * @returns {{ value: string, onChange: Function, onBlur: Function, onKeyDown: Function }}
 */
export function useNumericPreference({ value, onSave, min = 0, max = Infinity }) {
  const [draft, setDraft] = useState('')

  useEffect(() => {
    setDraft(value > 0 ? String(value) : '')
  }, [value])

  const commit = () => {
    let next = parseFloat(draft)
    if (Number.isNaN(next) || next < min) next = min
    if (next > max) next = max
    setDraft(next > 0 ? String(next) : '')
    if (next !== value) onSave(next)
  }

  return {
    value: draft,
    onChange: (event) => setDraft(event.target.value),
    onBlur: commit,
    onKeyDown: (event) => {
      if (event.key === 'Enter') event.currentTarget.blur()
    }
  }
}
