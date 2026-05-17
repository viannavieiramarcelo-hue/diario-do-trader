import { useMemo } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { Tag, BarChart2, Brain, Star } from 'lucide-react'
import { BEHAVIORAL_INSIGHTS_DISPLAY_LIMIT } from '../utils/math/index'
import './StatsSetups.css'

const UNCATEGORIZED_LABEL = 'Não Informado'
const UNCATEGORIZED_ALERT_THRESHOLD = 0.3 // 30%

/**
 * Soma trades sem categoria ("Não Informado") em um grupo.
 */
function isOnlyUncategorizedDimension(data) {
  return (
    Array.isArray(data) &&
    data.length === 1 &&
    data[0]?.name === UNCATEGORIZED_LABEL &&
    (data[0]?.totalTrades ?? 0) > 0
  )
}

function countUncategorized(group) {
  if (!Array.isArray(group)) return 0
  const found = group.find((g) => g.name === UNCATEGORIZED_LABEL)
  return found ? found.totalTrades || 0 : 0
}

function StatsBehavioral({ stats }) {
  const navigate = useNavigate()
  if (!stats) return null

  // P0.5 — Diagnóstico de cobertura de categorização
  const groupsMeta = [
    {
      key: 'contexto',
      label: 'Contexto de Mercado',
      data: stats.statsByContextoMercado
    },
    {
      key: 'emocional',
      label: 'Estado Emocional',
      data: stats.statsByEstadoEmocional
    },
    {
      key: 'execucao',
      label: 'Nota de Execução',
      data: stats.statsByNotaExecucao
    }
  ]

  const totalTrades = stats.totalTrades || 0
  const coverageReport = groupsMeta
    .map((g) => {
      const uncategorized = countUncategorized(g.data)
      const pct = totalTrades > 0 ? uncategorized / totalTrades : 0
      return { ...g, uncategorized, pct }
    })
    .filter((g) => g.pct >= UNCATEGORIZED_ALERT_THRESHOLD && g.uncategorized > 0)

  const maxUncategorized = coverageReport.reduce(
    (acc, g) => (g.uncategorized > acc ? g.uncategorized : acc),
    0
  )
  const showCategorizeAlert = coverageReport.length > 0 && maxUncategorized > 0

  const consolidateMirroredUncategorized = useMemo(() => {
    if (
      !stats.statsByContextoMercado ||
      !stats.statsByEstadoEmocional ||
      !stats.statsByNotaExecucao
    )
      return false
    return (
      isOnlyUncategorizedDimension(stats.statsByContextoMercado) &&
      isOnlyUncategorizedDimension(stats.statsByEstadoEmocional) &&
      isOnlyUncategorizedDimension(stats.statsByNotaExecucao)
    )
  }, [stats.statsByContextoMercado, stats.statsByEstadoEmocional, stats.statsByNotaExecucao])

  const renderSegmentCard = (item, index) => {
    const wrClass = item.winRate >= 55 ? 'high' : item.winRate >= 45 ? 'medium' : 'low'
    return (
      <div key={`${item.name}-${index}`} className="setup-card">
        <div className="setup-card-header">
          <div className="setup-rank-badge">{index + 1}</div>
          <span className="setup-name" title={item.name}>
            {item.name}
          </span>
          <span className="setup-trades-count">{item.totalTrades} trades</span>
        </div>

        <div className="setup-stats-grid">
          <div className="setup-stat">
            <span className="setup-stat-label">Tx. Acerto</span>
            <span className="setup-stat-value">{item.winRate}%</span>
            <div className="setup-winrate-bar">
              <div className={`setup-winrate-fill ${wrClass}`} style={{ width: `${item.winRate}%` }} />
            </div>
          </div>
          <div className="setup-stat">
            <span className="setup-stat-label">Expectativa</span>
            <span
              className={`setup-stat-value ${item.expectancy >= 0 ? 'positive' : 'negative'}`}
            >
              {item.expectancy}R
            </span>
          </div>
          <div className="setup-stat">
            <span className="setup-stat-label">Resultado</span>
            <span className={`setup-stat-value ${item.result >= 0 ? 'positive' : 'negative'}`}>
              R$ {item.result}
            </span>
          </div>
        </div>
      </div>
    )
  }

  /**
   * Comparativo comportamental repetido não agrega quando todos os buckets são só
   * "Não Informado"; mostrar um espelho do recorte e um CTA.
   */
  const renderGroup = (title, data, Icon) => {
    return (
      <div className="bento-card area-side-10 stats-behavioral-card">
        <div className="bento-card-header">
          <span className="stats-behavioral-card__title-row">
            <Icon className="stats-behavioral-card__icon" size={18} strokeWidth={2} aria-hidden />
            <span className="bento-card-title">{title}</span>
          </span>
          <span className="bento-card-sub">{data?.length || 0} categorias</span>
        </div>
        {data && data.length > 0 ? (
          <div className="setup-stats-content">{data.map((item, index) => renderSegmentCard(item, index))}</div>
        ) : (
          <div className="setup-empty-state">
            Preencha o campo correspondente nos trades (ex.: contexto de mercado ou humor) para ver
            o comparativo aqui.
          </div>
        )}
      </div>
    )
  }

  const insights = stats.insightsBehavioral

  const handleNavigateToDiary = () => {
    navigate('/', { state: { focusOnIncomplete: true, fromStatsPage: true } })
  }

  return (
    <>
      {showCategorizeAlert && (
        <div
          className="stats-categorize-banner"
          role="region"
          aria-label="Trades sem categorização comportamental"
        >
          <div className="stats-categorize-banner__icon" aria-hidden>
            <Tag size={18} />
          </div>
          <div className="stats-categorize-banner__body">
            <span className="stats-categorize-banner__title">
              Trades sem categoria comportamental
            </span>
            <span className="stats-categorize-banner__text">
              {coverageReport.map((g, i) => (
                <span key={g.key}>
                  <strong>{g.uncategorized}</strong> em <em>{g.label}</em>
                  {i < coverageReport.length - 1 ? ' · ' : ''}
                </span>
              ))}
              {' — '}
              categorize para destravar insights de execução, emocional e regime de mercado.
            </span>
          </div>
          <button
            type="button"
            className="stats-categorize-banner__cta"
            onClick={handleNavigateToDiary}
          >
            Revisar no Diário
          </button>
        </div>
      )}

      {insights && insights.length > 0 && (
        <div
          className="stats-insights-strip stats-insights-strip--behavioral"
          role="region"
          aria-label="Insights comportamentais versus média global do recorte"
        >
          <div className="stats-insights-strip__head">
            <span className="stats-insights-strip__title">
              Insights comportamentais (vs média global do recorte)
            </span>
            <span
              className="stats-insights-strip__hint"
              title={`Critérios: segmentos com N≥8 trades e expectativa em R pelo menos 0,12R abaixo da média global do recorte (mesmo filtro de datas e ativo desta página). Exibimos até ${BEHAVIORAL_INSIGHTS_DISPLAY_LIMIT} destaques ordenados por score. Não implica causalidade — serve para priorizar o que revisar na semana. Texto orienta revisão semanal de regras.`}
            >
              {`N≥8 · Δ≥0,12R · até ${BEHAVIORAL_INSIGHTS_DISPLAY_LIMIT}`}
            </span>
          </div>
          <ul className="stats-insights-strip__list">
            {insights.map((item) => (
              <li
                key={item.id}
                className={`stats-insights-strip__item stats-insights-strip__item--${item.severity}`}
              >
                {item.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      {consolidateMirroredUncategorized ? (
        <div className="stats-behavioral-grid stats-behavioral-grid--consolidated">
          <div className="bento-card area-side-10 stats-behavioral-card stats-behavioral-consolidated">
            <div className="bento-card-header">
              <span className="bento-card-title">Contexto, emoção e execução</span>
              <span className="bento-card-sub">Espelho do recorte · sem categorias</span>
            </div>
            <p className="stats-behavioral-consolidated__lead">
              As três dimensões mostram apenas <strong>{UNCATEGORIZED_LABEL}</strong> — repetir o
              mesmo card três vezes não ajuda na evolução. Use o panorama abaixo como referência do
              recorte atual e enriqueça os trades no Diário.
            </p>
            <div className="setup-stats-content">
              {renderSegmentCard(stats.statsByContextoMercado[0], 0)}
            </div>
            <div className="stats-behavioral-consolidated__footer">
              <button type="button" className="stats-behavioral-consolidated__cta" onClick={handleNavigateToDiary}>
                Enriquecer no Diário
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="stats-behavioral-grid">
          {renderGroup('Contexto de Mercado', stats.statsByContextoMercado, BarChart2)}
          {renderGroup('Estado Emocional', stats.statsByEstadoEmocional, Brain)}
          {renderGroup('Nota de Execução', stats.statsByNotaExecucao, Star)}
        </div>
      )}
    </>
  )
}

StatsBehavioral.propTypes = {
  stats: PropTypes.shape({
    totalTrades: PropTypes.number,
    statsByContextoMercado: PropTypes.array,
    statsByEstadoEmocional: PropTypes.array,
    statsByNotaExecucao: PropTypes.array,
    insightsBehavioral: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.string.isRequired,
        category: PropTypes.string,
        text: PropTypes.string.isRequired,
        severity: PropTypes.oneOf(['high', 'med'])
      })
    )
  })
}

export default StatsBehavioral
