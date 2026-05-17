/**
 * Validador de Trades
 *
 * Camada de validação server-side para garantir integridade
 * e segurança dos dados de trades.
 *
 * @module validation/tradeValidator
 */

/**
 * Regras de validação para campos
 */
const VALIDATION_RULES = {
  // Strings obrigatórios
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

  // Números obrigatórios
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

  // Números opcionais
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

  // Datetime opcional
  datetime_saida: {
    required: false,
    type: 'datetime'
  },

  // Strings opcionais
  categoria: {
    required: false,
    type: 'string',
    enum: ['Day Trade', 'Swing Trade', 'Position'],
    maxLength: 50
  },

  // ✅ CORRIGIDO: Adicionado Forex e Cripto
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

  // Paths de mídia (sem limite para Base64)
  path_imagem: {
    required: false,
    type: 'string',
    maxLength: 1000
  },

  path_video: {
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

  nota_execucao: {
    required: false,
    type: 'number',
    min: 1,
    max: 5,
    integer: true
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
  },

  mfe: {
    required: false,
    type: 'number',
    min: 0,
    max: 999999.99
  },

  mae: {
    required: false,
    type: 'number',
    min: 0,
    max: 999999.99
  }
}

/**
 * Valida um campo individual
 *
 * @param {string} fieldName - Nome do campo
 * @param {any} value - Valor a validar
 * @param {object} rules - Regras de validação
 * @returns {{valid: boolean, error?: string}}
 */
function validateField(fieldName, value, rules) {
  // Campo obrigatório
  if (rules.required && (value === null || value === undefined || value === '')) {
    return {
      valid: false,
      error: rules.message || `${fieldName} é obrigatório`
    }
  }

  // Se não obrigatório e vazio, passa
  if (!rules.required && (value === null || value === undefined || value === '')) {
    return { valid: true }
  }

  // Validação de tipo
  if (rules.type === 'string') {
    if (typeof value !== 'string') {
      return {
        valid: false,
        error: `${fieldName} deve ser uma string`
      }
    }

    // ✅ ADICIONADO: Skip validação de tamanho para Base64 (mídia)
    const isBase64Media = value.startsWith('data:image/') || value.startsWith('data:video/')

    if (!isBase64Media) {
      // Comprimento mínimo
      if (rules.minLength && value.length < rules.minLength) {
        return {
          valid: false,
          error: `${fieldName} deve ter no mínimo ${rules.minLength} caracteres`
        }
      }

      // Comprimento máximo
      if (rules.maxLength && value.length > rules.maxLength) {
        return {
          valid: false,
          error: `${fieldName} deve ter no máximo ${rules.maxLength} caracteres`
        }
      }
    }

    // Padrão regex
    if (rules.pattern && !rules.pattern.test(value)) {
      return {
        valid: false,
        error: rules.message || `${fieldName} está em formato inválido`
      }
    }

    // Enum (valores permitidos)
    if (rules.enum && !rules.enum.includes(value)) {
      return {
        valid: false,
        error: `${fieldName} deve ser um dos seguintes: ${rules.enum.join(', ')}`
      }
    }
  }

  if (rules.type === 'number') {
    const num = typeof value === 'string' ? parseFloat(value) : value

    if (isNaN(num)) {
      return {
        valid: false,
        error: rules.message || `${fieldName} deve ser um número válido`
      }
    }

    // Número inteiro
    if (rules.integer && !Number.isInteger(num)) {
      return {
        valid: false,
        error: `${fieldName} deve ser um número inteiro`
      }
    }

    // Valor mínimo
    if (rules.min !== undefined && num < rules.min) {
      return {
        valid: false,
        error: rules.message || `${fieldName} deve ser maior ou igual a ${rules.min}`
      }
    }

    // Valor máximo
    if (rules.max !== undefined && num > rules.max) {
      return {
        valid: false,
        error: `${fieldName} deve ser menor ou igual a ${rules.max}`
      }
    }
  }

  if (rules.type === 'datetime') {
    // Valida formato de datetime do SQLite (YYYY-MM-DD HH:MM:SS)
    const datetimeRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/

    if (!datetimeRegex.test(value)) {
      return {
        valid: false,
        error: `${fieldName} deve estar no formato YYYY-MM-DD HH:MM:SS`
      }
    }

    // Verifica se é uma data válida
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

/**
 * Sanitiza string removendo caracteres perigosos
 *
 * @param {string} str - String a sanitizar
 * @returns {string} String sanitizada
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return str

  // Remove caracteres de controle
  return (
    str
      // eslint-disable-next-line no-control-regex
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      .trim()
  )
}

/**
 * Valida trade completo
 *
 * @param {object} trade - Dados do trade
 * @returns {{valid: boolean, errors: object, sanitized?: object}}
 */
export function validateTrade(trade) {
  const errors = {}
  const sanitized = {}

  // Valida cada campo
  for (const [fieldName, rules] of Object.entries(VALIDATION_RULES)) {
    const value = trade[fieldName]
    const result = validateField(fieldName, value, rules)

    if (!result.valid) {
      errors[fieldName] = result.error
    }

    // Sanitiza strings
    if (rules.type === 'string' && value) {
      sanitized[fieldName] = sanitizeString(value)
    } else {
      sanitized[fieldName] = value
    }
  }

  // Validações de lógica de negócio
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

/**
 * Validações de lógica de negócio
 *
 * @param {object} trade - Trade sanitizado
 * @returns {{valid: boolean, errors: object}}
 */
function validateBusinessLogic(trade) {
  const errors = {}

  // Data de saída não pode ser anterior à entrada
  if (trade.datetime_saida && trade.datetime_entrada) {
    const entrada = new Date(trade.datetime_entrada)
    const saida = new Date(trade.datetime_saida)

    if (saida < entrada) {
      errors.datetime_saida = 'Data de saída não pode ser anterior à data de entrada'
    }
  }

  // Nota: preço de entrada igual ao preço de saída é válido (trade breakeven / "zero a zero")

  // Validar stop e alvo
  if (trade.tipo_operacao === 'Compra') {
    // Em compra: stop < entrada < alvo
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
    // Em venda: alvo < entrada < stop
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

/**
 * Valida ID de trade
 *
 * @param {any} id - ID a validar
 * @returns {{valid: boolean, error?: string}}
 */
export function validateTradeId(id) {
  const numId = parseInt(id)

  if (isNaN(numId) || numId <= 0) {
    return {
      valid: false,
      error: 'ID do trade inválido'
    }
  }

  return { valid: true }
}
