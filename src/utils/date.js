import { MS_IN_HOUR, MS_IN_MINUTE } from './constants'

/**
 * Utilitários de Formatação e Manipulação de Datas
 * * Módulo centralizado para operações com data/hora no diário do trader.
 * Garante consistência de formatação e evita duplicação de código.
 * * @module utils/date
 */

/**
 * Retorna a data/hora atual no formato ISO compatível com input datetime-local
 * Ajusta para timezone local removendo o offset UTC.
 * @returns {string} 'YYYY-MM-DDTHH:mm'
 */
export const getCurrentDateTimeISO = () => {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
}

/**
 * Converte datetime do formato banco de dados para formato input datetime-local
 * @param {string|null} datetime - 'YYYY-MM-DD HH:mm:ss'
 * @returns {string} 'YYYY-MM-DDTHH:mm'
 */
export const formatToDateTimeInput = (datetime) => {
  if (!datetime) return ''
  return datetime.replace(' ', 'T').slice(0, 16)
}

/**
 * Converte datetime do formato input datetime-local para formato do banco
 * @param {string|null} datetime - 'YYYY-MM-DDTHH:mm'
 * @returns {string|null} 'YYYY-MM-DD HH:mm:ss'
 */
export const formatToDatabase = (datetime) => {
  if (!datetime) return null
  return datetime.replace('T', ' ') + ':00'
}

/**
 * Formata data/hora para exibição em pt-BR (formato curto)
 * @returns {string} 'DD/MM/YYYY HH:mm'
 */
export const formatDateTime = (datetime) => {
  if (!datetime) return ''
  const date = new Date(datetime.replace(' ', 'T'))
  const dateStr = date.toLocaleDateString('pt-BR')
  const timeStr = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${dateStr} ${timeStr}`
}

/**
 * Formata data/hora para exibição em pt-BR (formato completo com segundos)
 * @returns {string} 'DD/MM/YYYY, HH:mm:ss'
 */
export const formatDateTimeFull = (datetime) => {
  if (!datetime) return '-'
  const date = new Date(datetime.replace(' ', 'T'))
  return date.toLocaleString('pt-BR')
}

/**
 * Calcula a duração entre duas datas em horas e minutos
 * @returns {string} 'Xh Ym' ou '-'
 */
export const calculateDuration = (startDatetime, endDatetime) => {
  if (!startDatetime || !endDatetime) return '-'

  try {
    const start = new Date(startDatetime.replace(' ', 'T'))
    const end = new Date(endDatetime.replace(' ', 'T'))
    const diffMs = end - start

    if (diffMs < 0) return '-'

    const hours = Math.floor(diffMs / MS_IN_HOUR)
    const minutes = Math.floor((diffMs % MS_IN_HOUR) / MS_IN_MINUTE)

    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  } catch {
    return '-'
  }
}

/**
 * Formata apenas a data (sem hora) para exibição em pt-BR
 * @returns {string} 'DD/MM/YYYY'
 */
export const formatDate = (datetime) => {
  if (!datetime) return ''
  const date = new Date(datetime.replace(' ', 'T'))
  return date.toLocaleDateString('pt-BR')
}

/**
 * Formata apenas a hora (sem data) para exibição em pt-BR
 * @returns {string} 'HH:mm'
 */
export const formatTime = (datetime) => {
  if (!datetime) return ''
  const date = new Date(datetime.replace(' ', 'T'))
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Verifica se uma string de data é válida
 * @returns {boolean}
 */
export const isValidDateTime = (datetime) => {
  if (!datetime) return false
  const date = new Date(datetime.replace(' ', 'T'))
  return !isNaN(date.getTime())
}

// ==========================================
// NOVAS FUNÇÕES (Layout Hero/Journal)
// ==========================================

/**
 * Retorna data estilizada para o modal (Ex: 19 Nov, 2025)
 * Utiliza Intl.DateTimeFormat para consistência sem dependências
 * * @param {string|null} datetime - Data no formato do banco
 * @returns {string} Data formatada
 */
export const getDateFromDate = (datetime) => {
  if (!datetime) return '-'
  try {
    const date = new Date(datetime.replace(' ', 'T'))
    if (isNaN(date.getTime())) return '-'

    // Formata dia
    const day = date.getDate().toString().padStart(2, '0')

    // Formata mês curto (nov)
    const month = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
    const monthCap = month.charAt(0).toUpperCase() + month.slice(1) // Capitaliza (Nov)

    // Formata ano
    const year = date.getFullYear()

    return `${day} ${monthCap}, ${year}`
  } catch {
    return '-'
  }
}

/**
 * Retorna apenas a HORA formatada para o modal (Ex: 10:45)
 * Wrapper seguro para extração de hora
 * * @param {string|null} datetime - Data no formato do banco
 * @returns {string} Hora formatada
 */
export const getTimeFromDate = (datetime) => {
  if (!datetime) return ''
  try {
    const date = new Date(datetime.replace(' ', 'T'))
    if (isNaN(date.getTime())) return ''

    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

/**
 * Data local de hoje no formato YYYY-MM-DD (para agrupar risco diário).
 */
export const getLocalDateKeyToday = () => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const MS_PER_LOCAL_DAY = 24 * 60 * 60 * 1000

/**
 * Dias de calendário entre duas datas no fuso local (não intervalo de 24h).
 * Ex.: revisão ontem 23h → consulta hoje 01h = 1 dia (não "hoje").
 */
export function calendarDaysSince(fromDate, toDate = new Date()) {
  const from = fromDate instanceof Date ? fromDate : new Date(fromDate)
  const to = toDate instanceof Date ? toDate : new Date(toDate)
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0

  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((end.getTime() - start.getTime()) / MS_PER_LOCAL_DAY)
}

/**
 * Extrai YYYY-MM-DD de datetime-local ou do formato do banco.
 * @param {string|null|undefined} datetimeInput
 * @returns {string|null}
 */
export const toLocalDateKey = (datetimeInput) => {
  if (!datetimeInput || typeof datetimeInput !== 'string') return null
  const s = datetimeInput.trim()
  const head = s.includes('T') ? s.split('T')[0] : s.split(' ')[0]
  return /^\d{4}-\d{2}-\d{2}$/.test(head) ? head : null
}

/**
 * Formata chave YYYY-MM-DD para exibição curta em pt-BR.
 */
export const formatDateKeyPt = (yyyyMmDd) => {
  if (!yyyyMmDd || !/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd)) return ''
  const [y, m, d] = yyyyMmDd.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}
