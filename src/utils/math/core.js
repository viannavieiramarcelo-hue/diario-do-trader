/**
 * Core math utilities for the trading diary
 * Basic helpers for number conversion and formatting
 */

import { GAUGE_MAX_VALUE, MAX_SAMPLE_SIZE } from '../constants'

// Re-export constants for consumers that might need them
export { GAUGE_MAX_VALUE, MAX_SAMPLE_SIZE }

/**
 * Converte string ou number para float seguro.
 * Resolve problemas de vírgula vs ponto.
 */
export const toSafeNumber = (val) => {
  if (val === '' || val === null || val === undefined) return 0
  if (typeof val === 'number') return val
  // Troca vírgula por ponto se necessário e converte
  const num = parseFloat(val.toString().replace(',', '.'))
  // Normaliza -0 para 0 (edge case do JavaScript)
  return isNaN(num) ? 0 : num === 0 ? 0 : num
}

/**
 * Resolve imprecisões de ponto flutuante (IEEE 754).
 * Ex: 0.1 + 0.2 -> 0.3 (e não 0.300000004)
 * @param {number} val Valor
 * @param {number} precision Casas decimais (padrão 2)
 */
export const roundFloat = (val, precision = 2) => {
  const factor = Math.pow(10, precision)
  // Corrigido: usar apenas Math.round para evitar problemas com negativos
  return Math.round(val * factor) / factor
}

/**
 * Formata um valor como moeda brasileira (BRL)
 * @param {number} val - Valor a formatar
 * @returns {string} Valor formatado
 */
export const formatCurrency = (val) => {
  // Proteção contra valores nulos ou indefinidos
  if (val === undefined || val === null || val === '') return '-'
  // Garante que seja número antes de formatar
  // Substitui espaço não-quebrável (U+00A0) por espaço normal
  return Number(val)
    .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    .replace(/\u00A0/g, ' ')
}
