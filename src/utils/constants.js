/**
 * Constantes da Aplicação Diário do Trader
 *
 * Centraliza todos os valores hardcoded, opções de dropdown,
 * limites e configurações da aplicação.
 *
 * @module utils/constants
 */

// ============================================================================
// VALORES PADRÃO DO FORMULÁRIO
// ============================================================================

/**
 * Valores padrão para novo trade
 */
export const DEFAULT_TRADE_VALUES = {
  categoria: 'Day Trade',
  ativo: '',
  tipo_ativo: 'Futuro',
  valor_tick: 1,
  qtd_contratos: 1,
  tipo_operacao: 'Compra',
  tipo_ordem: 'Mercado',
  tempo_grafico: '5m',
  datetime_entrada: '',
  datetime_saida: '',
  preco_entrada: '',
  preco_saida: '',
  preco_alvo: '',
  preco_stop: '',
  custo_operacional: 0,
  irrf_descontado: 0,
  path_imagem: '',
  path_video: '',
  setup: '',
  contexto: '',
  execucao: '',
  aprendizado: '',
  seguiu_plano: null,
  estado_emocional: null,
  nota_execucao: null,
  contexto_mercado: null,
  mfe: '',
  mae: ''
}

// ============================================================================
// OPÇÕES DE DROPDOWN
// ============================================================================

/**
 * Categorias de trade disponíveis
 */
export const TRADE_CATEGORIES = [
  { value: 'Day Trade', label: 'Day Trade' },
  { value: 'Swing Trade', label: 'Swing Trade' },
  { value: 'Position', label: 'Position' }
]

/**
 * Tipos de ativo negociáveis
 * ✅ CORRIGIDO: Adicionado Forex e Cripto
 */
export const ASSET_TYPES = [
  { value: 'Ação', label: 'Ação' },
  { value: 'Futuro', label: 'Futuro' },
  { value: 'Opção', label: 'Opção' },
  { value: 'Forex', label: 'Forex' },
  { value: 'Cripto', label: 'Cripto' }
]

/**
 * Tipos de operação (direção)
 */
export const OP_BUY = 'Compra'
export const OP_SELL = 'Venda'

export const OPERATION_TYPES = [
  { value: OP_BUY, label: 'Compra' },
  { value: OP_SELL, label: 'Venda' }
]

/**
 * Tipos de ordem de execução
 */
export const ORDER_TYPES = [
  { value: 'Mercado', label: 'Mercado' },
  { value: 'Limite', label: 'Limite' },
  { value: 'Stop', label: 'Stop' }
]

/**
 * Estados emocionais do trader
 */
export const EMOTIONAL_STATES = [
  { value: 'Calmo', label: '🧘 Calmo', emoji: '🧘' },
  { value: 'Ansioso', label: '😰 Ansioso', emoji: '😰' },
  { value: 'Eufórico', label: '🤩 Eufórico', emoji: '🤩' },
  { value: 'Medo', label: '😨 Medo', emoji: '😨' },
  { value: 'Tilt', label: '🤯 Tilt', emoji: '🤯' }
]

/**
 * Opções de contexto de mercado
 */
export const MARKET_CONTEXT_OPTIONS = [
  { value: 'Tendência Alta', label: 'Tendência Alta' },
  { value: 'Tendência Baixa', label: 'Tendência Baixa' },
  { value: 'Lateral', label: 'Lateral' },
  { value: 'Abertura', label: 'Abertura' }
]

/**
 * Timeframes de gráfico
 * ✅ CORRIGIDO: Formato curto (1m, 5m, 15m)
 */
export const CHART_TIMEFRAMES = [
  { value: '1m', label: '1m' },
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '30m', label: '30m' },
  { value: '1H', label: '1H' },
  { value: '4H', label: '4H' },
  { value: 'D', label: 'Diário' }
]

// ============================================================================
// LIMITES DE ARQUIVO
// ============================================================================

/**
 * Tamanho máximo para upload de imagem (5MB em bytes)
 */
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024

/**
 * Tamanho máximo para upload de vídeo (50MB em bytes)
 */
export const MAX_VIDEO_SIZE = 50 * 1024 * 1024

/**
 * Tipos MIME aceitos para imagens
 */
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

/**
 * Tipos MIME aceitos para vídeos
 */
export const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

// ============================================================================
// CONFIGURAÇÕES DE UX
// ============================================================================

/**
 * Tempo de debounce para validação de formulário (ms)
 */
export const FORM_VALIDATION_DEBOUNCE = 500

/**
 * Tempo de exibição de mensagem de sucesso (ms)
 */
export const SUCCESS_MESSAGE_DURATION = 1500

/**
 * Delays para interface (ms)
 */
export const MODAL_CLOSE_DELAY = 500
export const TOAST_DELAY_SHORT = 500
export const TOAST_DELAY_MEDIUM = 1000
export const TOAST_DELAY_LONG = 1500

// ============================================================================
// CONSTANTES DE TEMPO E CÁLCULO
// ============================================================================

export const MS_IN_MINUTE = 60 * 1000
export const MS_IN_HOUR = 60 * 60 * 1000
export const MINUTES_IN_HOUR = 60

export const GAUGE_MAX_VALUE = 999
export const MAX_SAMPLE_SIZE = 100

// ============================================================================
// MENSAGENS DE VALIDAÇÃO
// ============================================================================

/**
 * Mensagens de erro de validação
 */
export const VALIDATION_MESSAGES = {
  required: 'Campo obrigatório',
  invalidNumber: 'Deve ser um número válido',
  positiveNumber: 'Deve ser maior que zero',
  invalidDate: 'Data inválida',
  imageTooLarge: `Imagem muito grande. Máximo: ${MAX_IMAGE_SIZE / (1024 * 1024)}MB`,
  videoTooLarge: `Vídeo muito grande. Máximo: ${MAX_VIDEO_SIZE / (1024 * 1024)}MB`,
  invalidImageFormat: 'Formato inválido. Use apenas: JPEG, PNG, GIF ou WebP',
  invalidVideoFormat: 'Formato inválido. Use apenas: MP4, WebM ou MOV'
}

/**
 * Mensagens de feedback do sistema
 */
export const SYSTEM_MESSAGES = {
  saving: 'Salvando...',
  saveSuccess: 'Trade salvo com sucesso!',
  deleteConfirm: 'Tem certeza que deseja excluir este registro permanentemente?',
  deleteError: 'Erro ao excluir',
  loadError: 'Falha ao carregar o diário. Verifique o banco de dados.',
  validationError: 'Erro inesperado ao validar.',
  noRecords: 'Nenhum registro encontrado.',
  clickToStart: 'Clique em "Novo Trade" para começar.'
}

// ============================================================================
// CAMPOS OBRIGATÓRIOS
// ============================================================================

/**
 * Lista de campos obrigatórios no formulário
 */
export const REQUIRED_FIELDS = ['ativo', 'preco_entrada', 'datetime_entrada']

// ============================================================================
// CLASSES CSS CONDICIONAIS
// ============================================================================

/**
 * Mapeamento de estados para classes CSS
 */
export const INPUT_STATE_CLASSES = {
  error: 'input-error',
  valid: 'input-valid',
  default: ''
}

/**
 * Mapeamento de resultados para classes CSS
 */
export const RESULT_CLASSES = {
  profit: 'lucro',
  loss: 'prejuizo',
  open: 'aberto',
  closed: 'fechado'
}
