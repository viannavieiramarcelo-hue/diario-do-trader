import PropTypes from 'prop-types'
import { Target, TrendingUp, TrendingDown, Gauge } from 'lucide-react'
import { formatCurrency } from '../utils/math/index'
import './StatsExecution.css'

/**
 * Painel "Execução" — consolida MFE/MAE médios, razão MFE/MAE e Eficiência
 * de captura, com mini-insight sobre o tipo de problema de execução.
 *
 * Lógica do insight:
 *  • Eficiência <30% e razão MFE/MAE alta → "alface" (saindo muito cedo).
 *  • Razão MFE/MAE <1.2 → stops muito apertados / movimentos pouco a favor.
 *  • Eficiência ≥70% → captura saudável.
 */
function buildInsight({ avgMfe, avgMae, ratio, efficiency, mfeCount, maeCount }) {
  const samplesOk = mfeCount >= 10 && maeCount >= 10
  if (!samplesOk) {
    return {
      tone: 'muted',
      text: 'Preencha MFE/MAE em mais trades para receber diagnóstico de execução.'
    }
  }

  if (efficiency >= 70) {
    return {
      tone: 'positive',
      text: `Boa captura: você está retendo ~${efficiency}% do movimento planejado em média.`
    }
  }

  if (ratio < 1.2) {
    return {
      tone: 'warning',
      text: `MFE médio (${formatCurrency(avgMfe)}) muito próximo do MAE (${formatCurrency(avgMae)}) — seu stop pode estar apertado demais, ou os setups têm pouco follow-through.`
    }
  }

  if (efficiency > 0 && efficiency < 30) {
    return {
      tone: 'warning',
      text: `Você está saindo cedo: captura média ~${efficiency}% do MFE. Avalie usar parciais ou trail mais largo.`
    }
  }

  if (efficiency >= 30 && efficiency < 70) {
    return {
      tone: 'neutral',
      text: `Captura média ~${efficiency}% — espaço para melhorar trail/alvo sem trocar setup.`
    }
  }

  return {
    tone: 'neutral',
    text: 'Padrão MFE/MAE registrado. Compare semana a semana para detectar deriva de execução.'
  }
}

function StatsExecution({ stats }) {
  if (!stats) return null
  const excursions = stats.averageExcursions || {}
  const efficiency = stats.efficiencyIndex?.value ?? null
  const avgMfe = excursions.avgMfe || 0
  const avgMae = excursions.avgMae || 0
  const mfeCount = excursions.mfeCount || 0
  const maeCount = excursions.maeCount || 0

  // Sem nenhum MFE/MAE registrado → não renderiza o painel (evita ruído).
  if (mfeCount === 0 && maeCount === 0) return null

  const ratio = avgMae > 0 ? avgMfe / avgMae : 0
  const insight = buildInsight({
    avgMfe,
    avgMae,
    ratio,
    efficiency: Number(efficiency) || 0,
    mfeCount,
    maeCount
  })

  const ratioTone = ratio === 0 ? 'neutral' : ratio < 1.2 ? 'negative' : ratio < 1.8 ? 'neutral' : 'positive'

  return (
    <section className="bento-card stats-execution" aria-labelledby="stats-execution-heading">
      <div className="stats-execution__header">
        <div className="stats-execution__title-row">
          <Target size={18} className="stats-execution__icon" aria-hidden />
          <h2 id="stats-execution-heading" className="stats-execution__title">
            Execução
          </h2>
        </div>
        <p className="stats-execution__lead">
          Onde o preço foi a favor (MFE) vs contra (MAE) durante o trade, e o quanto disso você
          conseguiu capturar.
        </p>
      </div>

      <div className="stats-execution__grid">
        <div
          className="stats-exec-metric"
          title={`MFE médio: maior excursão a favor do trade. Baseado em ${mfeCount} trade(s) com MFE registrado.`}
        >
          <span className="stats-exec-metric__label">
            <TrendingUp size={12} aria-hidden /> MFE médio
          </span>
          <span className="stats-exec-metric__value stats-exec-metric__value--positive">
            {formatCurrency(avgMfe)}
          </span>
          <span className="stats-exec-metric__sub">N = {mfeCount}</span>
        </div>

        <div
          className="stats-exec-metric"
          title={`MAE médio: maior excursão contra o trade. Baseado em ${maeCount} trade(s) com MAE registrado.`}
        >
          <span className="stats-exec-metric__label">
            <TrendingDown size={12} aria-hidden /> MAE médio
          </span>
          <span className="stats-exec-metric__value stats-exec-metric__value--negative">
            {formatCurrency(avgMae)}
          </span>
          <span className="stats-exec-metric__sub">N = {maeCount}</span>
        </div>

        <div
          className={`stats-exec-metric stats-exec-metric--${ratioTone}`}
          title="Razão MFE/MAE: quantos reais foram a favor em média para cada real contra. Acima de 1.5 indica setups com follow-through saudável."
        >
          <span className="stats-exec-metric__label">
            <Gauge size={12} aria-hidden /> Razão MFE/MAE
          </span>
          <span className="stats-exec-metric__value">
            {ratio > 0 ? ratio.toFixed(2) : '—'}
            {ratio > 0 && <span className="stats-exec-metric__suffix">×</span>}
          </span>
          <span className="stats-exec-metric__sub">
            {ratio === 0 ? 'sem MAE' : ratio < 1.2 ? 'apertado' : ratio < 1.8 ? 'ok' : 'saudável'}
          </span>
        </div>

        {efficiency != null && (
          <div
            className="stats-exec-metric"
            title="Eficiência: % do MFE que você capturou como resultado. Saídas antecipadas reduzem este índice."
          >
            <span className="stats-exec-metric__label">
              <Target size={12} aria-hidden /> Eficiência
            </span>
            <span
              className={`stats-exec-metric__value ${
                efficiency >= 70
                  ? 'stats-exec-metric__value--positive'
                  : efficiency < 30
                    ? 'stats-exec-metric__value--negative'
                    : ''
              }`}
            >
              {efficiency}
              <span className="stats-exec-metric__suffix">%</span>
            </span>
            <span className="stats-exec-metric__sub">do MFE</span>
          </div>
        )}
      </div>

      <div className={`stats-execution__insight stats-execution__insight--${insight.tone}`}>
        {insight.text}
      </div>
    </section>
  )
}

StatsExecution.propTypes = {
  stats: PropTypes.shape({
    averageExcursions: PropTypes.shape({
      avgMfe: PropTypes.number,
      avgMae: PropTypes.number,
      mfeCount: PropTypes.number,
      maeCount: PropTypes.number
    }),
    efficiencyIndex: PropTypes.shape({
      value: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
    })
  })
}

export default StatsExecution
