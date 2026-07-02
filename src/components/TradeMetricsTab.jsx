import PropTypes from 'prop-types'
import { formatCurrency, toSafeNumber } from '../utils'
import './TradeMetrics.css'

function formatRMultiple(value) {
  if (value === null || value === undefined) return null
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(1).replace('.', ',')}R`
}

function isMoneyFilled(value) {
  return value !== null && value !== undefined && value !== '' && !Number.isNaN(Number(value))
}

function DefineCta({ onClick, label = 'definir' }) {
  return (
    <button type="button" className="metric-define-cta" onClick={onClick}>
      {label}
    </button>
  )
}

DefineCta.propTypes = {
  onClick: PropTypes.func.isRequired,
  label: PropTypes.string
}

function TradeMetricsTab({ trade, metrics, onEdit }) {
  const handleEdit = () => onEdit(trade)
  const rLabel = formatRMultiple(metrics.rMultiple)
  const hasR = rLabel !== null
  const rIsProfit = hasR && metrics.rMultiple >= 0

  return (
    <div
      id="trade-panel-metricas"
      role="tabpanel"
      aria-labelledby="trade-tab-metricas"
      className="metrics-container"
    >
      <div className="metrics-hero-sticky">
        <div className="metrics-hero">
          <span className="hero-label">Resultado em R</span>

          {hasR ? (
            <div className={`hero-value ${rIsProfit ? 'profit' : 'loss'}`}>{rLabel}</div>
          ) : (
            <div className="hero-value hero-value--empty">
              —
              <span className="hero-value-hint">Defina o stop para calcular o R</span>
            </div>
          )}

          <div className="secondary-stats">
            <div className="stat-item">
              <span className="stat-label">Líquido</span>
              <span className={`stat-value ${metrics.isProfit ? 'profit' : 'loss'}`}>
                {formatCurrency(metrics.liquido)}
              </span>
            </div>

            <div className="stat-divider" />

            <div className="stat-item">
              <span className="stat-label">Pontos</span>
              <span className={`stat-value ${metrics.isProfit ? 'profit' : 'loss'}`}>
                {metrics.pontos > 0 ? '+' : ''}
                {metrics.pontos}
              </span>
            </div>

            <div className="stat-divider" />

            <div className="stat-item">
              <span className="stat-label">Contratos</span>
              <span className="stat-value stat-value--neutral">{trade.qtd_contratos}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="metrics-scroll-body">
        <div className="metrics-section">
          <h3 className="section-title">Níveis de Preço</h3>

          <div className="price-levels-container">
            <div className="price-level-row">
              <div className="level-label-group">
                <div className="level-dot target" />
                <span className="level-label">Alvo (Target)</span>
              </div>
              {trade.preco_alvo ? (
                <span className="level-value target">
                  {toSafeNumber(trade.preco_alvo).toFixed(2)}
                </span>
              ) : (
                <DefineCta onClick={handleEdit} />
              )}
            </div>

            <div className="price-level-row nested">
              <div className="level-label-group nested">
                <span className="level-label">Saída</span>
              </div>
              {trade.preco_saida ? (
                <span className="level-value">{toSafeNumber(trade.preco_saida).toFixed(2)}</span>
              ) : (
                <DefineCta onClick={handleEdit} />
              )}
            </div>

            <div className="price-level-row">
              <div className="level-label-group">
                <div className="level-dot entry" />
                <span className="level-label">Entrada</span>
              </div>
              {trade.preco_entrada ? (
                <span className="level-value">{toSafeNumber(trade.preco_entrada).toFixed(2)}</span>
              ) : (
                <DefineCta onClick={handleEdit} />
              )}
            </div>

            <div className="price-level-row">
              <div className="level-label-group">
                <div className="level-dot stop" />
                <span className="level-label">Stop Loss</span>
              </div>
              {trade.preco_stop ? (
                <span className="level-value stop">
                  {toSafeNumber(trade.preco_stop).toFixed(2)}
                </span>
              ) : (
                <DefineCta onClick={handleEdit} />
              )}
            </div>
          </div>
        </div>

        <div className="metrics-section">
          <h3 className="section-title">Desempenho</h3>

          <div className="metrics-grid">
            <div className="metric-card">
              <span className="metric-card-label">R:R planejado (alvo)</span>
              {metrics.riskReward && metrics.riskReward !== 'N/A' ? (
                <span className="metric-card-value">{metrics.riskReward}</span>
              ) : (
                <DefineCta onClick={handleEdit} />
              )}
            </div>

            <div className="metric-card">
              <span className="metric-card-label">Eficiência de captura</span>
              <span className="metric-card-value">
                {metrics.efficiency !== null && metrics.efficiency !== undefined
                  ? `${metrics.efficiency}%`
                  : '—'}
              </span>
            </div>

            <div className="metric-card">
              <span className="metric-card-label">Duração</span>
              <span className="metric-card-value">{metrics.duration}</span>
            </div>
          </div>
        </div>

        <details className="metrics-disclosure">
          <summary className="metrics-disclosure__summary">Financeiro</summary>

          <div className="metrics-grid metrics-disclosure__body">
            <div className="metric-card">
              <span className="metric-card-label">Bruto</span>
              <span className="metric-card-value metric-card-value--muted">
                {formatCurrency(metrics.bruto)}
              </span>
            </div>

            <div className="metric-card">
              <span className="metric-card-label">Custo Operacional</span>
              {isMoneyFilled(trade.custo_operacional) ? (
                <span className="metric-card-value metric-card-value--muted">
                  {formatCurrency(metrics.custosOp)}
                </span>
              ) : (
                <span className="metric-card-value metric-card-value--empty">não informado</span>
              )}
            </div>
          </div>
        </details>
      </div>
    </div>
  )
}

TradeMetricsTab.propTypes = {
  trade: PropTypes.shape({
    qtd_contratos: PropTypes.number,
    preco_alvo: PropTypes.number,
    preco_saida: PropTypes.number,
    preco_entrada: PropTypes.number,
    preco_stop: PropTypes.number,
    custo_operacional: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
  }).isRequired,
  metrics: PropTypes.shape({
    liquido: PropTypes.number,
    bruto: PropTypes.number,
    pontos: PropTypes.number,
    isProfit: PropTypes.bool,
    riskReward: PropTypes.string,
    duration: PropTypes.string,
    custosOp: PropTypes.number,
    rMultiple: PropTypes.number,
    efficiency: PropTypes.number
  }).isRequired,
  onEdit: PropTypes.func.isRequired
}

export default TradeMetricsTab
