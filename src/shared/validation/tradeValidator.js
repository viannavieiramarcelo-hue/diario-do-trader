/**
 * Validador de Trades (compartilhado main + web).
 *
 * @module shared/validation/tradeValidator
 */

import { normalizeSeguiuPlanoToForm } from '../trade/seguiuPlano.js'

const VALIDATION_RULES = {
  ativo: {
    required: true,
    type: 'string',
    minLength: 1,
    maxLength: 50,
    pattern: /^[A-Z0-9]+$/,
    message: 'Ativo deve conter apenas letras maiúsculas e números (ex: WDOZ24)'
  },

  tipo_operacao: {
    required: true,
    type: 'string',
    enum: ['Compra', 'Venda'],
    message: 'Tipo de operação deve ser "Compra" ou "Venda"'
  },

  datetime_entrada: {
    required: true,
    type: 'datetime',
    message: 'Data/hora de entrada é obrigatória'
  },

  preco_entrada: {
    required: true,
    type: 'number',
    min: 0.01,
    max: 9999999.99,
    message: 'Preço de entrada deve ser maior que zero'
  },

  valor_tick: {
    required: true,
    type: 'number',
    min: 0.01,
    max: 1000,
    message: 'Valor do tick deve ser maior que zero'
  },

  qtd_contratos: {
    required: true,
    type: 'number',
    min: 0.01,
    max: 99999,
    message: 'Quantidade de contratos deve ser um número positivo'
  },

  preco_saida: {
    required: false,
    type: 'number',
    min: 0.01,
    max: 9999999.99,
    message: 'Preço de saída deve ser maior que zero'
  },

  preco_alvo: {
    required: false,
    type: 'number',
    min: 0.01,
    max: 9999999.99
  },

  preco_stop: {
    required: false,
    type: 'number',
    min: 0.01,
    max: 9999999.99
  },

  custo_operacional: {
    required: false,
    type: 'number',
    min: 0,
    max: 999999.99
  },

  irrf_descontado: {
    required: false,
    type: 'number',
    min: 0,
    max: 999999.99
  },

  datetime_saida: {
    required: false,
    type: 'datetime'
  },

  categoria: {
    required: false,
    type: 'string',
    enum: ['Day Trade', 'Swing Trade', 'Position'],
    maxLength: 50
  },

  tipo_ativo: {
    required: false,
    type: 'string',
    enum: ['Ação', 'Futuro', 'Opção', 'Forex', 'Cripto'],
    maxLength: 50
  },

  tipo_ordem: {
    required: false,
    type: 'string',
    enum: ['Mercado', 'Limite', 'Stop'],
    maxLength: 50
  },

  tempo_grafico: {
    required: false,
    type: 'string',
    maxLength: 50
  },

  setup: {
    required: false,
    type: 'string',
    maxLength: 500
  },

  contexto: {
    required: false,
    type: 'string',
    maxLength: 15000
  },

  execucao: {
    required: false,
    type: 'string',
    maxLength: 15000
  },

  aprendizado: {
    required: false,
    type: 'string',
    maxLength: 15000
  },

  path_imagem: {
    required: false,
    type: 'string',
    maxLength: 1000
  },

  seguiu_plano: {
    required: false,
    type: 'number',
    min: 0,
    max: 1,
    integer: true
  },

  estado_emocional: {
    required: false,
    type: 'string',
    enum: ['Calmo', 'Ansioso', 'Eufórico', 'Medo', 'Tilt'],
    maxLength: 20
  },

  contexto_mercado: {
    required: false,
    type: 'string',
    enum: ['Tendência Alta', 'Tendência Baixa', 'Lateral', 'Abertura'],
    maxLength: 50
  },

  narrativa_bruta: {
    required: false,
    type: 'string',
    maxLength: 50000
  },

  atlas_analysis: {
    required: false,
    type: 'string',
    maxLength: 50000
  },

  modelo_al_brooks: {
    required: false,
    type: 'string',
    maxLength: 100
  }
}

function validateField(fieldName, value, rules) {
  if (rules.required && (value === null || value === undefined || value === '')) {
    return {
      valid: false,
      error: rules.message || `${fieldName} é obrigatório`
    }
  }

  if (!rules.required && (value === null || value === undefined || value === '')) {
    return { valid: true }
  }

  if (rules.type === 'string') {
    if (typeof value !== 'string') {
      return {
        valid: false,
        error: `${fieldName} deve ser uma string`
      }
    }

    const isBase64Media = value.startsWith('data:image/')

    if (!isBase64Media) {
      if (rules.minLength && value.length < rules.minLength) {
        return {
          valid: false,
          error: `${fieldName} deve ter no mínimo ${rules.minLength} caracteres`
        }
      }

      if (rules.maxLength && value.length > rules.maxLength) {
        return {
          valid: false,
          error: `${fieldName} deve ter no máximo ${rules.maxLength} caracteres`
        }
      }
    }

    if (rules.pattern && !rules.pattern.test(value)) {
      return {
        valid: false,
        error: rules.message || `${fieldName} está em formato inválido`
      }
    }

    if (rules.enum && !rules.enum.includes(value)) {
      return {
        valid: false,
        error: `${fieldName} deve ser um dos seguintes: ${rules.enum.join(', ')}`
      }
    }
  }

  if (rules.type === 'number') {
    if (fieldName === 'seguiu_plano') {
      const formValue = normalizeSeguiuPlanoToForm(value)
      if (formValue === null && value !== null && value !== undefined && value !== '') {
        return {
          valid: false,
          error: rules.message || `${fieldName} deve ser 0 ou 1`
        }
      }

      if (formValue !== null) {
        if (rules.min !== undefined && formValue < rules.min) {
          return {
            valid: false,
            error: rules.message || `${fieldName} deve ser maior ou igual a ${rules.min}`
          }
        }

        if (rules.max !== undefined && formValue > rules.max) {
          return {
            valid: false,
            error: rules.message || `${fieldName} deve ser menor ou igual a ${rules.max}`
          }
        }
      }

      return { valid: true }
    }

    const num = typeof value === 'string' ? parseFloat(value) : value

    if (isNaN(num)) {
      return {
        valid: false,
        error: rules.message || `${fieldName} deve ser um número válido`
      }
    }

    if (rules.integer && !Number.isInteger(num)) {
      return {
        valid: false,
        error: `${fieldName} deve ser um número inteiro`
      }
    }

    if (rules.min !== undefined && num < rules.min) {
      return {
        valid: false,
        error: rules.message || `${fieldName} deve ser maior ou igual a ${rules.min}`
      }
    }

    if (rules.max !== undefined && num > rules.max) {
      return {
        valid: false,
        error: `${fieldName} deve ser menor ou igual a ${rules.max}`
      }
    }
  }

  if (rules.type === 'datetime') {
    const datetimeRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/

    if (!datetimeRegex.test(value)) {
      return {
        valid: false,
        error: `${fieldName} deve estar no formato YYYY-MM-DD HH:MM:SS`
      }
    }

    const date = new Date(value)
    if (isNaN(date.getTime())) {
      return {
        valid: false,
        error: `${fieldName} não é uma data válida`
      }
    }
  }

  return { valid: true }
}

function sanitizeString(str) {
  if (typeof str !== 'string') return str

  return (
    str
      // eslint-disable-next-line no-control-regex
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      .trim()
  )
}

export function validateTrade(trade) {
  const errors = {}
  const sanitized = {}

  for (const [fieldName, rules] of Object.entries(VALIDATION_RULES)) {
    const value = trade[fieldName]
    const result = validateField(fieldName, value, rules)

    if (!result.valid) {
      errors[fieldName] = result.error
    }

    if (rules.type === 'string') {
      if (value === null || value === undefined || value === '') {
        sanitized[fieldName] = rules.required ? value : null
      } else {
        sanitized[fieldName] = sanitizeString(value)
      }
    } else if (rules.type === 'number') {
      if (value === null || value === undefined || value === '') {
        sanitized[fieldName] = null
      } else if (fieldName === 'seguiu_plano') {
        sanitized[fieldName] = normalizeSeguiuPlanoToForm(value)
      } else {
        const num = typeof value === 'number' ? value : parseFloat(value)
        sanitized[fieldName] = Number.isFinite(num) ? num : value
      }
    } else if (rules.type === 'datetime') {
      sanitized[fieldName] = value === '' || value === null || value === undefined ? null : value
    } else {
      sanitized[fieldName] = value
    }
  }

  const businessValidation = validateBusinessLogic(sanitized)
  if (!businessValidation.valid) {
    Object.assign(errors, businessValidation.errors)
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized
  }
}

function validateBusinessLogic(trade) {
  const errors = {}

  if (trade.datetime_saida && trade.datetime_entrada) {
    const entrada = new Date(trade.datetime_entrada)
    const saida = new Date(trade.datetime_saida)

    if (saida < entrada) {
      errors.datetime_saida = 'Data de saída não pode ser anterior à data de entrada'
    }
  }

  if (trade.tipo_operacao === 'Compra') {
    if (trade.preco_stop && trade.preco_entrada) {
      const stop = parseFloat(trade.preco_stop)
      const entrada = parseFloat(trade.preco_entrada)

      if (stop >= entrada) {
        errors.preco_stop = 'Em operações de compra, o stop deve ser menor que o preço de entrada'
      }
    }

    if (trade.preco_alvo && trade.preco_entrada) {
      const alvo = parseFloat(trade.preco_alvo)
      const entrada = parseFloat(trade.preco_entrada)

      if (alvo <= entrada) {
        errors.preco_alvo = 'Em operações de compra, o alvo deve ser maior que o preço de entrada'
      }
    }
  }

  if (trade.tipo_operacao === 'Venda') {
    if (trade.preco_stop && trade.preco_entrada) {
      const stop = parseFloat(trade.preco_stop)
      const entrada = parseFloat(trade.preco_entrada)

      if (stop <= entrada) {
        errors.preco_stop = 'Em operações de venda, o stop deve ser maior que o preço de entrada'
      }
    }

    if (trade.preco_alvo && trade.preco_entrada) {
      const alvo = parseFloat(trade.preco_alvo)
      const entrada = parseFloat(trade.preco_entrada)

      if (alvo >= entrada) {
        errors.preco_alvo = 'Em operações de venda, o alvo deve ser menor que o preço de entrada'
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  }
}

export function validateTradeId(id) {
  if (id == null || id === '') {
    return {
      valid: false,
      error: 'ID do trade inválido'
    }
  }

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (typeof id === 'string' && uuidRegex.test(id)) {
    return { valid: true }
  }

  const numId = parseInt(id, 10)
  if (!Number.isNaN(numId) && numId > 0) {
    return { valid: true }
  }

  return {
    valid: false,
    error: 'ID do trade inválido'
  }
}

/**
 * Campos permitidos no patch qualitativo (sinal comportamental / caminho rápido).
 * Alinhado ao sinal comportamental em `behavioralCategorization`.
 * @type {ReadonlyArray<string>}
 */
export const QUALITATIVE_PATCH_FIELDS = Object.freeze([
  'setup',
  'contexto_mercado',
  'estado_emocional',
  'seguiu_plano'
])

const QUALITATIVE_PATCH_FIELD_SET = new Set(QUALITATIVE_PATCH_FIELDS)

/**
 * Valida um patch parcial só com campos do sinal comportamental.
 * Exige ao menos um campo conhecido; rejeita chaves desconhecidas.
 *
 * @param {object} partial
 * @returns {{ valid: boolean, errors: Record<string, string>, sanitized: Record<string, unknown> }}
 */
export function validateQualitativePatch(partial) {
  const errors = {}
  const sanitized = {}

  if (!partial || typeof partial !== 'object' || Array.isArray(partial)) {
    return {
      valid: false,
      errors: { _form: 'Patch qualitativo inválido' },
      sanitized
    }
  }

  const keys = Object.keys(partial)
  if (keys.length === 0) {
    return {
      valid: false,
      errors: { _form: 'Informe ao menos um campo qualitativo para atualizar' },
      sanitized
    }
  }

  for (const fieldName of keys) {
    if (!QUALITATIVE_PATCH_FIELD_SET.has(fieldName)) {
      errors[fieldName] = `Campo não permitido no patch qualitativo: ${fieldName}`
      continue
    }

    const rules = VALIDATION_RULES[fieldName]
    const value = partial[fieldName]
    const result = validateField(fieldName, value, rules)

    if (!result.valid) {
      errors[fieldName] = result.error
      continue
    }

    if (rules.type === 'string') {
      if (value === null || value === undefined || value === '') {
        sanitized[fieldName] = null
      } else {
        sanitized[fieldName] = sanitizeString(value)
      }
    } else if (fieldName === 'seguiu_plano') {
      if (value === null || value === undefined || value === '') {
        sanitized[fieldName] = null
      } else {
        sanitized[fieldName] = normalizeSeguiuPlanoToForm(value)
      }
    } else {
      sanitized[fieldName] = value
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized
  }
}
