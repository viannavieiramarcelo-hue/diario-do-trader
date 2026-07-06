import PropTypes from 'prop-types'
import {
  BarChart3,
  Clock,
  Crosshair,
  Layers,
  LogOut,
  ShieldAlert,
  Target,
  TrendingUp
} from 'lucide-react'
import { formatCurrency, OP_SELL, toSafeNumber } from '../utils'
import { MATRIX_TOOLTIPS } from '../utils/performanceTooltips'
import './TradeMetrics.css'

function formatRMultiple(value) {
  if (value === null || value === undefined) return null
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(1).replace('.', ',')}R`
}

function formatPrice(value) {
  return toSafeNumber(value).toFixed(2)
}

function buildPriceMap(trade) {
  const entry = trade.preco_entrada ? toSafeNumber(trade.preco_entrada) : null
  if (entry == null) return null

  const stop = trade.preco_stop ? toSafeNumber(trade.preco_stop) : null
  const target = trade.preco_alvo ? toSafeNumber(trade.preco_alvo) : null
  const exit = trade.preco_saida ? toSafeNumber(trade.preco_saida) : null

  const points = [entry]
  if (stop != null) points.push(stop)
  if (target != null) points.push(target)
  if (exit != null) points.push(exit)
  if (points.length < 2) return null

  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1
  const isShort = trade.tipo_operacao === OP_SELL

  // Compra: esquerda = stop (preço menor), direita = alvo (preço maior).
  // Venda: eixo invertido — esquerda = stop (preço maior), direita = alvo/lucro (preço menor).
  const pct = (price) => {
    const ratio = isShort ? (max - price) / range : (price - min) / range
    return Math.min(100, Math.max(0, ratio * 100))
  }

  return {
    entry: pct(entry),
    stop: stop != null ? pct(stop) : null,
    target: target != null ? pct(target) : null,
    exit: exit != null ? pct(exit) : null
  }
}

function DefineCta({ onClick, label = 'definir' }) {
  return (
    <button type="button" className="met-define-cta" onClick={onClick}>
      {label}
    </button>
  )
}

DefineCta.propTypes = {
  onClick: PropTypes.func.isRequired,
  label: PropTypes.string
}

function KpiTile({ label, value, tone = 'neutral' }) {
  return (
    <div className={`met-kpi met-kpi--${tone}`}>
      <span className="met-kpi__label">{label}</span>
      <span className="met-kpi__value">{value}</span>
    </div>
  )
}

KpiTile.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.node.isRequired,
  tone: PropTypes.oneOf(['profit', 'loss', 'neutral'])
}

function LevelRow({ tone, Icon, label, hint, value, onDefine }) {
  return (
    <div className={`met-level met-level--${tone}`}>
      <div className="met-level__head">
        <span className={`met-level__icon met-level__icon--${tone}`} aria-hidden>
          <Icon />
        </span>
        <div className="met-level__titles">
          <span className="met-level__label">{label}</span>
          {hint ? <span className="met-level__hint">{hint}</span> : null}
        </div>
      </div>
      {value != null ? (
        <span className={`met-level__value met-level__value--${tone}`}>{value}</span>
      ) : (
        <DefineCta onClick={onDefine} />
      )}
    </div>
  )
}

LevelRow.propTypes = {
  tone: PropTypes.string.isRequired,
  Icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  hint: PropTypes.string,
  value: PropTypes.string,
  onDefine: PropTypes.func.isRequired
}

function PerfTile({ Icon, label, hint, value, barPct, barTone }) {
  return (
    <div className="met-perf-tile" title={hint} aria-label={hint}>
      <div className="met-perf-tile__head">
        <span className="met-perf-tile__icon" aria-hidden>
          <Icon />
        </span>
        <span className="met-perf-tile__label">{label}</span>
      </div>
      <span className="met-perf-tile__value">{value}</span>
      {barPct != null ? (
        <div className="met-perf-tile__bar" aria-hidden>
          <span
            className={`met-perf-tile__bar-fill met-perf-tile__bar-fill--${barTone}`}
            style={{ width: `${Math.min(100, Math.max(0, barPct))}%` }}
          />
        </div>
      ) : null}
    </div>
  )
}

PerfTile.propTypes = {
  Icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  hint: PropTypes.string,
  value: PropTypes.node.isRequired,
  barPct: PropTypes.number,
  barTone: PropTypes.oneOf(['good', 'mid', 'low'])
}

function TradeMetricsTab({ trade, metrics, onEdit }) {
  const handleEdit = () => onEdit(trade)
  const rLabel = formatRMultiple(metrics.rMultiple)
  const hasR = rLabel !== null
  const rIsProfit = hasR && metrics.rMultiple >= 0
  const outcomeTone = hasR ? (rIsProfit ? 'profit' : 'loss') : 'empty'
  const priceMap = buildPriceMap(trade)

  const hasEfficiency = metrics.efficiency !== null && metrics.efficiency !== undefined
  const efficiencyTone =
    !hasEfficiency || metrics.efficiency >= 70
      ? 'good'
      : metrics.efficiency >= 40
        ? 'mid'
        : 'low'

  const resultTone = metrics.isProfit ? 'profit' : metrics.liquido < 0 ? 'loss' : 'neutral'

  return (
    <div
      id="trade-panel-metricas"
      role="tabpanel"
      aria-labelledby="trade-tab-metricas"
      className="met-view"
    >
      <article className={`met-outcome met-outcome--${outcomeTone}`}>
        <div className="met-outcome__head">
          <div className="met-outcome__title-row">
            <span className="met-outcome__icon" aria-hidden>
              <TrendingUp />
            </span>
            <div className="met-outcome__titles">
              <span className="met-outcome__label">Resultado em R</span>
              <span className="met-outcome__hint">Performance normalizada pelo risco (stop)</span>
            </div>
          </div>
        </div>

        <div className="met-outcome__body">
          {hasR ? (
            <div className={`met-outcome__r ${rIsProfit ? 'is-profit' : 'is-loss'}`}>{rLabel}</div>
          ) : (
            <div className="met-outcome__empty">
              <span className="met-outcome__r met-outcome__r--placeholder">—</span>
              <p className="met-outcome__empty-text">
                Defina o stop para calcular o múltiplo de R deste trade.
              </p>
              <button type="button" className="met-outcome__cta" onClick={handleEdit}>
                Completar níveis
              </button>
            </div>
          )}

          <div className="met-outcome__kpis">
            <KpiTile
              label="Líquido"
              value={formatCurrency(metrics.liquido)}
              tone={resultTone === 'neutral' ? 'neutral' : resultTone}
            />
            <KpiTile
              label="Pontos"
              value={
                <>
                  {metrics.pontos > 0 ? '+' : ''}
                  {metrics.pontos}
                </>
              }
              tone={resultTone === 'neutral' ? 'neutral' : resultTone}
            />
            <KpiTile label="Contratos" value={trade.qtd_contratos ?? '—'} tone="neutral" />
          </div>
        </div>
      </article>

      <article className="met-card met-card--levels">
        <div className="met-card__head">
          <div className="met-card__title-row">
            <span className="met-card__icon met-card__icon--levels" aria-hidden>
              <Layers />
            </span>
            <div className="met-card__titles">
              <span className="met-card__label">Mapa de preços</span>
              <span className="met-card__hint">Níveis planejados e execução real</span>
            </div>
          </div>
        </div>

        <div className="met-card__body">
          {priceMap ? (
            <div className="met-map" aria-hidden>
              <div className="met-map__track">
                {priceMap.stop != null ? (
                  <span
                    className="met-map__pin met-map__pin--stop"
                    style={{ left: `${priceMap.stop}%` }}
                  />
                ) : null}
                <span
                  className="met-map__pin met-map__pin--entry"
                  style={{ left: `${priceMap.entry}%` }}
                />
                {priceMap.exit != null ? (
                  <span
                    className="met-map__pin met-map__pin--exit"
                    style={{ left: `${priceMap.exit}%` }}
                  />
                ) : null}
                {priceMap.target != null ? (
                  <span
                    className="met-map__pin met-map__pin--target"
                    style={{ left: `${priceMap.target}%` }}
                  />
                ) : null}
              </div>
              <div className="met-map__legend">
                <span>Stop</span>
                <span>Entrada</span>
                <span>Alvo</span>
              </div>
            </div>
          ) : null}

          <div className="met-levels">
            <LevelRow
              tone="target"
              Icon={Target}
              label="Alvo"
              hint="Target planejado"
              value={trade.preco_alvo ? formatPrice(trade.preco_alvo) : null}
              onDefine={handleEdit}
            />
            <LevelRow
              tone="exit"
              Icon={LogOut}
              label="Saída"
              hint="Preço de fechamento"
              value={trade.preco_saida ? formatPrice(trade.preco_saida) : null}
              onDefine={handleEdit}
            />
            <LevelRow
              tone="entry"
              Icon={Crosshair}
              label="Entrada"
              hint="Preço de abertura"
              value={trade.preco_entrada ? formatPrice(trade.preco_entrada) : null}
              onDefine={handleEdit}
            />
            <LevelRow
              tone="stop"
              Icon={ShieldAlert}
              label="Stop loss"
              hint="Limite de risco"
              value={trade.preco_stop ? formatPrice(trade.preco_stop) : null}
              onDefine={handleEdit}
            />
          </div>
        </div>
      </article>

      <article className="met-card met-card--perf">
        <div className="met-card__head">
          <div className="met-card__title-row">
            <span className="met-card__icon met-card__icon--perf" aria-hidden>
              <BarChart3 />
            </span>
            <div className="met-card__titles">
              <span className="met-card__label">Análise de execução</span>
              <span className="met-card__hint">Qualidade do plano vs. resultado</span>
            </div>
          </div>
        </div>

        <div className="met-card__body">
          <div className="met-perf-grid">
            <PerfTile
              Icon={Target}
              label="R:R planejado"
              hint="Relação risco-retorno entre stop e alvo"
              value={
                metrics.riskReward && metrics.riskReward !== 'N/A' ? (
                  metrics.riskReward
                ) : (
                  <DefineCta onClick={handleEdit} />
                )
              }
            />
            <PerfTile
              Icon={TrendingUp}
              label="Eficiência"
              hint={MATRIX_TOOLTIPS.efficiency}
              value={hasEfficiency ? `${metrics.efficiency}%` : '—'}
              barPct={hasEfficiency ? metrics.efficiency : null}
              barTone={efficiencyTone}
            />
            <PerfTile
              Icon={Clock}
              label="Duração"
              hint="Tempo entre entrada e saída"
              value={metrics.duration}
            />
          </div>
        </div>
      </article>
    </div>
  )
}

TradeMetricsTab.propTypes = {
  trade: PropTypes.shape({
    qtd_contratos: PropTypes.number,
    preco_alvo: PropTypes.number,
    preco_saida: PropTypes.number,
    preco_entrada: PropTypes.number,
    preco_stop: PropTypes.number
  }).isRequired,
  metrics: PropTypes.shape({
    liquido: PropTypes.number,
    pontos: PropTypes.number,
    isProfit: PropTypes.bool,
    riskReward: PropTypes.string,
    duration: PropTypes.string,
    rMultiple: PropTypes.number,
    efficiency: PropTypes.number
  }).isRequired,
  onEdit: PropTypes.func.isRequired
}

export default TradeMetricsTab
