import PropTypes from 'prop-types'
import { BarChart3 } from 'lucide-react'
import './StatsInstitutionalPanel.css'
import { INSTITUTIONAL_TOOLTIPS } from '../utils/performanceTooltips'

/**
 * Classifica o coeficiente tipo Sharpe (R, não anualizado) em faixas qualitativas.
 * Referência prática: razão sinal/ruído por trade em unidades de risco.
 *  < 0.20: Ruim (ruído alto vs média)
 *  0.20 – 0.50: Médio
 *  0.50 – 1.00: Bom
 *  ≥ 1.00: Excelente
 */
const classifySharpeR = (value) => {
  if (!Number.isFinite(value)) return null
  if (value < 0.2) return { label: 'Ruim', tone: 'poor' }
  if (value < 0.5) return { label: 'Médio', tone: 'neutral' }
  if (value < 1.0) return { label: 'Bom', tone: 'good' }
  return { label: 'Excelente', tone: 'excellent' }
}

/**
 * Classifica o SQN (Van Tharp). Usa o `classification` se disponível,
 * senão deriva da faixa numérica de referência do próprio Tharp.
 */
const classifySqn = (value, classification) => {
  if (!Number.isFinite(value)) return null
  if (classification) {
    // Mapeia rótulos retornados pelo backend
    const map = {
      'Santo Graal': 'excellent',
      Excelente: 'excellent',
      Bom: 'good',
      Médio: 'neutral',
      'Abaixo da Média': 'poor',
      Pobre: 'poor'
    }
    return { label: classification, tone: map[classification] || 'neutral' }
  }
  if (value >= 3) return { label: 'Excelente', tone: 'excellent' }
  if (value >= 1.7) return { label: 'Bom', tone: 'good' }
  if (value >= 1) return { label: 'Médio', tone: 'neutral' }
  return { label: 'Pobre', tone: 'poor' }
}

const TOOLTIP_SHARPE = INSTITUTIONAL_TOOLTIPS.sharpe
const TOOLTIP_SQN = INSTITUTIONAL_TOOLTIPS.sqn
const TOOLTIP_MEAN_R = INSTITUTIONAL_TOOLTIPS.meanR
const TOOLTIP_STD_R = INSTITUTIONAL_TOOLTIPS.stdR
const TOOLTIP_N = INSTITUTIONAL_TOOLTIPS.nValid
const TOOLTIP_WINDOW = INSTITUTIONAL_TOOLTIPS.window

function Metric({ label, value, title, badge }) {
  return (
    <div className="stats-inst-metric" title={title}>
      <span className="stats-inst-metric__label">{label}</span>
      <span className="stats-inst-metric__value-row">
        <span className="stats-inst-metric__value">{value}</span>
        {badge && (
          <span className={`stats-inst-badge stats-inst-badge--${badge.tone}`}>{badge.label}</span>
        )}
      </span>
    </div>
  )
}

Metric.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.node.isRequired,
  title: PropTypes.string.isRequired,
  badge: PropTypes.shape({
    label: PropTypes.string.isRequired,
    tone: PropTypes.oneOf(['excellent', 'good', 'neutral', 'poor']).isRequired
  })
}

function StatsInstitutionalPanel({ stats, windowLabel }) {
  if (!stats) return null

  const { institutionalR, sqn, expectancyR } = stats

  const sharpeValid = Boolean(institutionalR?.isValid && institutionalR.value != null)
  const sharpeBadge = sharpeValid ? classifySharpeR(institutionalR.value) : null
  const sharpeDisplay = sharpeValid ? (
    <span className="stats-inst-sharpe-num">{institutionalR.value}</span>
  ) : (
    <span className="stats-inst-sharpe-num stats-inst-sharpe-num--muted">—</span>
  )

  const sqnBadge = sqn?.value != null ? classifySqn(sqn.value, sqn.classification) : null

  let sharpeFoot = 'Mínimo 2 trades com R válido e desvio não nulo.'
  if (institutionalR?.invalidReason === 'zero_variance') {
    sharpeFoot = 'Todos os R-múltiplos são iguais neste recorte (sem dispersão para normalizar).'
  } else if (institutionalR?.invalidReason === 'insufficient_sample' && institutionalR?.n === 1) {
    sharpeFoot =
      'Apenas 1 trade com R válido — agregue mais fechamentos para estimar o coeficiente.'
  }

  const nRv = institutionalR?.n != null ? institutionalR.n : 0
  const coefficientsDefaultOpen =
    sharpeValid || nRv >= 8 || institutionalR?.meanR != null || institutionalR?.stdR != null

  return (
    <section
      className="bento-card stats-institutional-panel"
      aria-labelledby="stats-institutional-heading"
    >
      <div className="stats-institutional-panel__header">
        <div className="stats-institutional-panel__title-row">
          <BarChart3 size={18} className="stats-institutional-panel__icon" aria-hidden />
          <h2 id="stats-institutional-heading" className="stats-institutional-panel__title">
            Métricas institucionais (R)
          </h2>
          <span className="stats-institutional-panel__window" title={TOOLTIP_WINDOW}>
            {windowLabel}
          </span>
        </div>
        <p className="stats-institutional-panel__lead">
          Coeficiente tipo Sharpe e qualidade amostral no mesmo recorte dos gráficos abaixo — para
          revisão de processo, não só de P&amp;L.
        </p>
      </div>

      <details
        className="stats-institutional-panel__coef-details"
        {...(coefficientsDefaultOpen ? { open: true } : {})}
      >
        <summary className="stats-institutional-panel__coef-summary">
          Sharpe · SQN · dispersão da amostra
          <span className="stats-institutional-panel__coef-summary-meta">
            N (R válido) ={' '}
            {institutionalR?.n != null ? institutionalR.n : (expectancyR?.tradesAnalisados ?? '—')}
          </span>
        </summary>
        <div className="stats-institutional-panel__grid">
          <div className="stats-inst-sharpe-card" title={TOOLTIP_SHARPE}>
            <span className="stats-inst-sharpe-card__label">Sharpe (R, não anual.)</span>
            <span className="stats-inst-sharpe-card__value-row">
              {sharpeDisplay}
              {sharpeBadge && (
                <span className={`stats-inst-badge stats-inst-badge--${sharpeBadge.tone}`}>
                  {sharpeBadge.label}
                </span>
              )}
            </span>
            <span className="stats-inst-sharpe-card__sub">{sharpeFoot}</span>
          </div>

          <Metric
            label="SQN"
            value={sqn?.value != null ? sqn.value : '—'}
            title={TOOLTIP_SQN}
            badge={sqnBadge}
          />
          <Metric
            label="Média R"
            value={institutionalR?.meanR != null ? `${institutionalR.meanR}R` : '—'}
            title={TOOLTIP_MEAN_R}
          />
          <Metric
            label="Desvio R (amostral)"
            value={institutionalR?.stdR != null ? `${institutionalR.stdR}R` : '—'}
            title={TOOLTIP_STD_R}
          />
          <Metric
            label="N (R válido)"
            value={
              institutionalR?.n != null ? institutionalR.n : (expectancyR?.tradesAnalisados ?? '—')
            }
            title={TOOLTIP_N}
          />
        </div>
      </details>

      <details className="stats-institutional-panel__weekly">
        <summary className="stats-institutional-panel__weekly-label">
          Uso sugerido (revisão semanal)
        </summary>
        <p className="stats-institutional-panel__weekly-text">
          Anote Sharpe e SQN no início da semana; na fechamento, repita com o mesmo filtro de datas.
          Se o P&amp;L melhorou mas o Sharpe (R) caiu, você pode estar assumindo mais variância por
          trade — alinhe tamanho e horários antes de escalar.
        </p>
      </details>
    </section>
  )
}

StatsInstitutionalPanel.propTypes = {
  stats: PropTypes.shape({
    institutionalR: PropTypes.object,
    sqn: PropTypes.object,
    expectancyR: PropTypes.object
  }),
  windowLabel: PropTypes.string.isRequired
}

export default StatsInstitutionalPanel
