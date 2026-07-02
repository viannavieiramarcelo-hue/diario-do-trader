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

/**
 * Status de exibição de uma competência mensal.
 * Só retorna PENDENTE/PAGO/ATRASADO quando há DARF devido (> 0).
 *
 * @returns {{ code: string, label: string }}
 */
export function resolveCompetenceStatus(month, payments) {
  if (!month) {
    return { code: 'NEUTRO', label: '—' }
  }

  if (month.darfAPagar > 0) {
    const paymentStatus = getPaymentStatus(payments, month.monthKey)
    const labels = {
      PENDENTE: 'Pendente',
      PAGO: 'Pago',
      ATRASADO: 'Atrasado'
    }
    return {
      code: paymentStatus,
      label: labels[paymentStatus] || paymentStatus
    }
  }

  if (month.lucroLiquido < 0) {
    return { code: 'ACUMULADO', label: 'Acumulado' }
  }

  if (month.swingTradeIsento && month.lucroLiquido > 0) {
    return { code: 'ISENTO', label: 'Isento' }
  }

  if (month.lucroLiquido > 0) {
    return { code: 'COMPENSADO', label: 'Compensado' }
  }

  return { code: 'NEUTRO', label: '—' }
}
