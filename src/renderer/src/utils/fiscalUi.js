/**
 * Helpers de UI para DARF / competências fiscais.
 */

export function formatMonthName(monthKey) {
  if (!monthKey) return '—'
  const [year, month] = monthKey.split('-')
  const months = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro'
  ]
  const index = parseInt(month, 10) - 1
  if (index < 0 || index > 11) return monthKey
  return `${months[index]} ${year}`
}

export function formatFiscalDate(date) {
  if (!date) return '-'
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('pt-BR')
}

/** Converte Date/string para ISO YYYY-MM-DD (persistência DARF). */
export function toFiscalDateIso(date) {
  if (!date) return null
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString().split('T')[0]
}

export function getPaymentStatus(payments, monthKey, tipo = 'DAY_TRADE') {
  const payment = payments.find((p) => p.month_key === monthKey && p.tipo === tipo)
  return payment?.status || 'PENDENTE'
}
