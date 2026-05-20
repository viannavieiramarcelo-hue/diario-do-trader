import PropTypes from 'prop-types'
import { formatCurrency, toSafeNumber } from '../utils'
import './TradeMetrics.css'

function TradeMetricsTab({ trade, metrics }) {
  return (
    <div
      id="trade-panel-metricas"
      role="tabpanel"
      aria-labelledby="trade-tab-metricas"
      className="metrics-container"
    >
      <div className="metrics-hero-sticky">
        <div className="metrics-hero">
          <span className="hero-label">Resultado Líquido</span>

          <div className={`hero-value ${metrics.isProfit ? 'profit' : 'loss'}`}>
            {formatCurrency(metrics.liquido)}
          </div>

          <div className="secondary-stats">
            <div className="stat-item">
              <span className="stat-label">Bruto</span>
              <span className="stat-value">{formatCurrency(metrics.bruto)}</span>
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
              <span className="level-value target">
                {trade.preco_alvo ? toSafeNumber(trade.preco_alvo).toFixed(2) : '-'}
              </span>
            </div>

            <div className="price-level-row nested">
              <div className="level-label-group nested">
                <span className="level-label">Saída</span>
              </div>
              <span className="level-value">
                {trade.preco_saida ? toSafeNumber(trade.preco_saida).toFixed(2) : '-'}
              </span>
            </div>

            <div className="price-level-row">
              <div className="level-label-group">
                <div className="level-dot entry" />
                <span className="level-label">Entrada</span>
              </div>
              <span className="level-value">
                {trade.preco_entrada ? toSafeNumber(trade.preco_entrada).toFixed(2) : '-'}
              </span>
            </div>

            <div className="price-level-row">
              <div className="level-label-group">
                <div className="level-dot stop" />
                <span className="level-label">Stop Loss</span>
              </div>
              <span className="level-value stop">
                {trade.preco_stop ? toSafeNumber(trade.preco_stop).toFixed(2) : '-'}
              </span>
            </div>
          </div>
        </div>

        {toSafeNumber(trade.risco_planejado_brl) > 0 && (
          <div className="metrics-section">
            <h3 className="section-title">Risco planejado (último save)</h3>
            <div className="metrics-grid">
              <div className="metric-card">
                <span className="metric-card-label">1R registrado (R$)</span>
                <span className="metric-card-value">
                  {formatCurrency(toSafeNumber(trade.risco_planejado_brl))}
                </span>
              </div>
              <div className="metric-card">
                <span className="metric-card-label">Pts até stop (registro)</span>
                <span className="metric-card-value">
                  {toSafeNumber(trade.risco_pts_ate_stop) > 0
                    ? `${toSafeNumber(trade.risco_pts_ate_stop)} pts`
                    : '—'}
                </span>
              </div>
            </div>
            <p className="metrics-footnote">
              Valores gravados na última alteração do trade. Métricas em R usam sempre o cálculo
              atual (entrada, stop, tick e quantidade).
            </p>
          </div>
        )}

        <div className="metrics-section">
          <h3 className="section-title">Métricas da Operação</h3>

          <div className="metrics-grid">
            <div className="metric-card">
              <span className="metric-card-label">R:R planejado (alvo)</span>
              <span className="metric-card-value">{metrics.riskReward}</span>
            </div>

            <div className="metric-card">
              <span className="metric-card-label">Duração</span>
              <span className="metric-card-value">{metrics.duration}</span>
            </div>

            <div className="metric-card">
              <span className="metric-card-label">Custo Operacional</span>
              <span className="metric-card-value metric-card-value--muted">
                {formatCurrency(metrics.custosOp)}
              </span>
            </div>

            <div className="metric-card">
              <span className="metric-card-label">IRRF Retido</span>
              <span className="metric-card-value metric-card-value--muted">
                {formatCurrency(metrics.irrf)}
              </span>
            </div>
          </div>
        </div>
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
    risco_planejado_brl: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    risco_pts_ate_stop: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
  }).isRequired,
  metrics: PropTypes.shape({
    liquido: PropTypes.number,
    bruto: PropTypes.number,
    pontos: PropTypes.number,
    isProfit: PropTypes.bool,
    riskReward: PropTypes.string,
    duration: PropTypes.string,
    custosOp: PropTypes.number,
    irrf: PropTypes.number
  }).isRequired
}

export default TradeMetricsTab
