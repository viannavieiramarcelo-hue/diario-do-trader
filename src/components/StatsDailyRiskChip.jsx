import { useMemo } from 'react'
import PropTypes from 'prop-types'
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react'

import { useUserPreference } from '../hooks/useUserPreference'
import { formatCurrency, sumRiskBrlForDay, sumRealizedPnlForDay } from '../utils/math/index'
import { getLocalDateKeyToday } from '../utils/date'
import './StatsDailyRiskChip.css'

function parsePositiveNumber(raw) {
  const n = Number.parseFloat(raw)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Tom pós-pregão: veredito pela perda realizada vs limite configurado. */
function getDisciplineTone(realizedLossPct) {
  if (realizedLossPct >= 100) return 'alert'
  if (realizedLossPct >= 80) return 'warn'
  return 'ok'
}

function getStatusLabel(tone) {
  if (tone === 'alert') return 'Violado'
  if (tone === 'warn') return 'Em alerta'
  return 'Respeitado'
}

function buildDisciplineTooltip({
  realizedPnl,
  realizedLossPct,
  riskBrl,
  plannedUsagePct,
  limitBrl,
  limitPct,
  tone
}) {
  const realizedLoss = Math.max(0, -realizedPnl)
  const lines = [
    `Revisão do dia: perda realizada ${formatCurrency(realizedLoss)} (${Math.round(realizedLossPct)}% do limite de ${formatCurrency(limitBrl)}).`
  ]

  if (tone === 'alert') {
    lines.push('Limite diário violado — revisar processo e operar amanhã com tamanho reduzido.')
  } else if (tone === 'warn') {
    lines.push('Perda próxima ao teto diário — vale revisar se houve overtrading ou revenge.')
  }

  if (plannedUsagePct > 0) {
    lines.push(
      `Contexto: risco planejado nas entradas ${formatCurrency(riskBrl)} (${Math.round(plannedUsagePct)}% do limite).`
    )
  }

  lines.push(`Limite configurado: ${limitPct}% do capital (${formatCurrency(limitBrl)}).`)
  return lines.join(' ')
}

/**
 * Pill de limite diário — layout footer do card Disciplina & Risco.
 */
function StatsDailyRiskChip({ trades, accountCapital }) {
  const { value: dailyLimitPct, loaded } = useUserPreference('daily_risk_limit_pct', {
    defaultValue: 0,
    parse: parsePositiveNumber
  })

  const summary = useMemo(() => {
    const capital = Number(accountCapital) || 0
    const limitPct = Number(dailyLimitPct) || 0

    if (!loaded || capital <= 0 || limitPct <= 0) return null

    const todayKey = getLocalDateKeyToday()
    const limitBrl = (capital * limitPct) / 100
    const riskBrl = sumRiskBrlForDay(trades, todayKey)
    const realizedPnl = sumRealizedPnlForDay(trades, todayKey)
    const plannedUsagePct = limitBrl > 0 ? (riskBrl / limitBrl) * 100 : 0
    const realizedLossPct =
      limitBrl > 0 ? (Math.max(0, -realizedPnl) / limitBrl) * 100 : 0
    const tone = getDisciplineTone(realizedLossPct)

    return {
      tone,
      statusLabel: getStatusLabel(tone),
      title: buildDisciplineTooltip({
        realizedPnl,
        realizedLossPct,
        riskBrl,
        plannedUsagePct,
        limitBrl,
        limitPct,
        tone
      })
    }
  }, [accountCapital, dailyLimitPct, loaded, trades])

  if (!summary) return null

  const StatusIcon = summary.tone === 'ok' ? CheckCircle2 : AlertTriangle

  return (
    <div
      className={`stats-daily-risk-chip stats-daily-risk-chip--${summary.tone}`}
      title={summary.title}
      aria-label={summary.title}
    >
      <span className="stats-daily-risk-chip__left">
        <ShieldAlert size={14} className="stats-daily-risk-chip__icon" aria-hidden />
        <span className="stats-daily-risk-chip__title">Limite Diário</span>
      </span>
      <span className="stats-daily-risk-chip__right">
        <StatusIcon size={14} className="stats-daily-risk-chip__status-icon" aria-hidden />
        <span className="stats-daily-risk-chip__status">{summary.statusLabel}</span>
      </span>
    </div>
  )
}

StatsDailyRiskChip.propTypes = {
  trades: PropTypes.array,
  accountCapital: PropTypes.number
}

StatsDailyRiskChip.defaultProps = {
  trades: [],
  accountCapital: 0
}

export default StatsDailyRiskChip
