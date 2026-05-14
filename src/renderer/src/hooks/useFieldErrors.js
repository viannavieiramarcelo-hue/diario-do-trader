/**
 * useFieldErrors
 *
 * Validação inline no onBlur para o formulário de trade. Devolve mensagens
 * curtas e direcionadas que serão exibidas abaixo de cada campo.
 *
 * Mantemos uma única fonte da verdade para regras simples no renderer; a
 * validação final continua sendo feita no main (tradeValidator.js).
 */

import { useState, useCallback } from 'react'
import { OP_BUY } from '../utils/constants'

const isEmpty = (v) => v === null || v === undefined || v === ''

const toNumber = (v) => {
  if (isEmpty(v)) return NaN
  const n = Number(v)
  return Number.isFinite(n) ? n : NaN
}

const VALIDATORS = {
  ativo: (v) => {
    if (isEmpty(v) || !String(v).trim()) return 'Informe o ativo'
    if (!/^[A-Za-z0-9]+$/.test(String(v).trim())) return 'Use apenas letras e números (ex.: WINFUT)'
    return null
  },
  valor_tick: (v) => {
    const n = toNumber(v)
    if (Number.isNaN(n)) return 'Informe o valor por ponto/tick'
    if (n <= 0) return 'Deve ser maior que zero'
    return null
  },
  qtd_contratos: (v) => {
    const n = toNumber(v)
    if (Number.isNaN(n)) return 'Informe a quantidade'
    if (n <= 0) return 'Deve ser maior que zero'
    return null
  },
  preco_entrada: (v) => {
    const n = toNumber(v)
    if (Number.isNaN(n)) return 'Preço de entrada é obrigatório'
    if (n <= 0) return 'Deve ser maior que zero'
    return null
  },
  preco_saida: (v) => {
    if (isEmpty(v)) return null
    const n = toNumber(v)
    if (Number.isNaN(n)) return 'Valor inválido'
    if (n <= 0) return 'Deve ser maior que zero'
    return null
  },
  preco_stop: (v, form) => {
    if (isEmpty(v)) return null
    const n = toNumber(v)
    if (Number.isNaN(n)) return 'Valor inválido'
    if (n <= 0) return 'Deve ser maior que zero'
    const entrada = toNumber(form?.preco_entrada)
    if (Number.isFinite(entrada) && entrada > 0) {
      if (form?.tipo_operacao === OP_BUY && n >= entrada)
        return 'Em compra o stop fica abaixo da entrada'
      if (form?.tipo_operacao && form.tipo_operacao !== OP_BUY && n <= entrada)
        return 'Em venda o stop fica acima da entrada'
    }
    return null
  },
  preco_alvo: (v, form) => {
    if (isEmpty(v)) return null
    const n = toNumber(v)
    if (Number.isNaN(n)) return 'Valor inválido'
    if (n <= 0) return 'Deve ser maior que zero'
    const entrada = toNumber(form?.preco_entrada)
    if (Number.isFinite(entrada) && entrada > 0) {
      if (form?.tipo_operacao === OP_BUY && n <= entrada)
        return 'Em compra o alvo fica acima da entrada'
      if (form?.tipo_operacao && form.tipo_operacao !== OP_BUY && n >= entrada)
        return 'Em venda o alvo fica abaixo da entrada'
    }
    return null
  },
  datetime_entrada: (v) => {
    if (isEmpty(v)) return 'Informe a data/hora de entrada'
    const d = new Date(v)
    if (Number.isNaN(d.getTime())) return 'Data/hora inválida'
    return null
  },
  datetime_saida: (v, form) => {
    if (isEmpty(v)) return null
    const d = new Date(v)
    if (Number.isNaN(d.getTime())) return 'Data/hora inválida'
    if (form?.datetime_entrada) {
      const entrada = new Date(form.datetime_entrada)
      if (!Number.isNaN(entrada.getTime()) && d.getTime() < entrada.getTime())
        return 'A saída deve ser depois da entrada'
    }
    return null
  },
  custo_operacional: (v) => {
    if (isEmpty(v)) return null
    const n = toNumber(v)
    if (Number.isNaN(n)) return 'Valor inválido'
    if (n < 0) return 'Não pode ser negativo'
    return null
  },
  irrf_descontado: (v) => {
    if (isEmpty(v)) return null
    const n = toNumber(v)
    if (Number.isNaN(n)) return 'Valor inválido'
    if (n < 0) return 'Não pode ser negativo'
    return null
  }
}

export const VALIDATED_FIELDS = Object.keys(VALIDATORS)

export function useFieldErrors() {
  const [errors, setErrors] = useState({})

  const validateField = useCallback((name, value, form) => {
    const fn = VALIDATORS[name]
    if (!fn) return null
    const message = fn(value, form) || null
    setErrors((prev) => {
      if (!message) {
        if (!(name in prev)) return prev
        const next = { ...prev }
        delete next[name]
        return next
      }
      if (prev[name] === message) return prev
      return { ...prev, [name]: message }
    })
    return message
  }, [])

  const validateAll = useCallback((form) => {
    const result = {}
    VALIDATED_FIELDS.forEach((field) => {
      const msg = VALIDATORS[field](form?.[field], form)
      if (msg) result[field] = msg
    })
    setErrors(result)
    return result
  }, [])

  const clearError = useCallback((name) => {
    setErrors((prev) => {
      if (!(name in prev)) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }, [])

  const resetErrors = useCallback(() => setErrors({}), [])

  return { errors, validateField, validateAll, clearError, resetErrors }
}
