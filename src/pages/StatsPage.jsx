import { useState, useMemo, useRef } from 'react'
import { useStatsData } from '../hooks/useStatsData'
import { useTrades } from '../hooks/useTrades'
import { useAccountCapital } from '../hooks/useAccountCapital'
import { useStatsPageFilters } from '../hooks/useStatsPageFilters'
import { buildNextActions } from '../utils/math/index'
import { getCurvePerformanceTone } from '../utils/performanceHealth'
import { meetsCoverage, coverageBlockedMessage } from '../utils/stats/dataCoverage'

import EquityChart from '../components/EquityChart'
import DataFetchError from '../components/DataFetchError'
import StatsFilterBar from '../components/StatsFilterBar'
import StatsKPICards from '../components/StatsKPICards'
import StatsMatrix from '../components/StatsMatrix'
import StatsDirectional from '../components/StatsDirectional'
import StatsSetups from '../components/StatsSetups'

import StatsNextActions from '../components/StatsNextActions'
import StatsReviewChip from '../components/StatsReviewChip'
import StatsDailyRiskChip from '../components/StatsDailyRiskChip'

import StatsPageSkeleton from '../components/StatsPageSkeleton'
import AtlasReportModal from '../components/AtlasReportModal'
import AtlasChat from '../components/AtlasChat'
import { Sparkles, CalendarRange, BarChart3, X as XIcon } from 'lucide-react'
import './StatsPageBento.css'

function StatsPage() {
  const { trades, isLoading: tradesLoading, error: tradesError, refreshTrades } = useTrades()
  const { accountCapital: initialCapital } = useAccountCapital()
  const [chartMode, setChartMode] = useState('financial') // 'financial' | 'r'

  // H1.1/H1.3 — ref para que os chips do header consigam abrir o range picker
  // e limpar o filtro de ativo sem duplicar o estado dos filtros.
  const filterBarRef = useRef(null)
  const [isAtlasModalOpen, setIsAtlasModalOpen] = useState(false)

  const {
    filters,
    handleFilterChange,
    tradesFilteredByAsset,
    memoizedDateFilter,
    statsWindowLabel,
    statsWindowShortLabel,
    isFiltered,
    availableAssets
  } = useStatsPageFilters(trades)

  const tradesForStats = tradesError ? [] : tradesFilteredByAsset

  const { stats, isLoading: isStatsLoading } = useStatsData(
    tradesForStats,
    memoizedDateFilter,
    initialCapital
  )
  const isLoading = tradesLoading || isStatsLoading

  const hasPerformanceData = Boolean(stats && stats.totalTrades > 0)
  const isEmptyPerformance = Boolean(stats && !tradesError && !isLoading && stats.totalTrades === 0)
  const emptyBecauseNoTrades = trades.length === 0

  const hasNextActions = useMemo(() => {
    if (!stats) return false
    const actions = buildNextActions(stats, { topN: 3 })
    return Array.isArray(actions) && actions.length > 0
  }, [stats])

  const curvePerformanceTone = useMemo(
    () => getCurvePerformanceTone(stats, chartMode),
    [stats, chartMode]
  )

  return (
    <div className="stats-page-container">
      <header className="app-header stats-page-header">
        {/* CONTEXT (esquerda) — "o que estou vendo agora":
            janela ativa → filtro de ativo. Descreve o estado da query atual. */}
        <div className="stats-page-header__context">
          {stats && (
            <button
              type="button"
              className={`stats-window-chip stats-window-chip--button ${isFiltered ? 'stats-window-chip--filtered' : ''}`}
              title={`${statsWindowLabel} Clique para alterar a janela.`}
              aria-label={`${statsWindowLabel} Clique para alterar a janela.`}
              onClick={() => filterBarRef.current?.openDatePicker()}
            >
              <CalendarRange size={14} className="stats-window-chip__icon" aria-hidden />
              <span className="stats-window-chip__label">{statsWindowShortLabel}</span>
              <span className="stats-window-chip__sep" aria-hidden />
              <span className="stats-window-chip__count">
                <strong>{stats.totalTrades}</strong> trades
              </span>
            </button>
          )}
          {/* H1.3 — chip removível para o filtro de ativo (sai do chip da janela
              para evitar ambiguidade entre "alterar período" e "limpar ativo"). */}
          {filters.search && String(filters.search).trim() ? (
            <span
              className="stats-asset-chip"
              title={`Filtrando por ${String(filters.search).trim()}. Clique no × para remover.`}
            >
              <span className="stats-asset-chip__label">{String(filters.search).trim()}</span>
              <button
                type="button"
                className="stats-asset-chip__remove"
                onClick={() => filterBarRef.current?.clearAsset()}
                aria-label={`Remover filtro de ativo ${String(filters.search).trim()}`}
              >
                <XIcon size={12} aria-hidden />
              </button>
            </span>
          ) : null}
        </div>

        {/* CENTER — engrenagem neutra: cápsula de filtros vive no meio do header
            como ponto de equilíbrio entre o "estado" (esquerda) e o "agir/revisar"
            (direita). Posição central reforça que mexer aqui afeta os dois lados. */}
        <div className="stats-page-header__center">
          <StatsFilterBar
            ref={filterBarRef}
            onFilterChange={handleFilterChange}
            availableAssets={availableAssets}
          />
        </div>

        {/* CONTROLS (direita) — guardrail diário + revisão + ATLAS secundário */}
        <div className="stats-page-header__controls">
          {hasPerformanceData && (
            <div
              className="stats-header-review-group"
              role="region"
              aria-label="Disciplina diária, revisão da performance e ATLAS"
            >
              <StatsDailyRiskChip trades={trades} accountCapital={initialCapital} />
              <StatsReviewChip trades={trades} />
              <button
                type="button"
                className="btn-cta-atlas btn-cta-atlas--secondary"
                onClick={() => setIsAtlasModalOpen(true)}
                title="Resumo inteligente com base nas suas métricas e operações registradas."
              >
                <Sparkles size={14} aria-hidden />
                Gerar revisão ATLAS
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Content Area */}
      <div className="stats-content">
        {tradesError ? (
          <DataFetchError
            title="Não foi possível carregar a performance"
            message={tradesError}
            onRetry={() => void refreshTrades({ notifyOnError: true, showLoading: true })}
          />
        ) : isLoading ? (
          <StatsPageSkeleton />
        ) : isEmptyPerformance ? (
          <div className="performance-empty" role="status">
            <div className="performance-empty__icon" aria-hidden>
              <BarChart3 size={42} strokeWidth={1.5} />
            </div>
            <h2 className="performance-empty__title">
              {emptyBecauseNoTrades
                ? 'Ainda não há operações para analisar'
                : 'Nenhuma operação neste recorte'}
            </h2>
            <p className="performance-empty__body">
              {emptyBecauseNoTrades ? (
                <>
                  Registre trades fechados no <strong>Diário</strong>: P&amp;L, risco (R) e
                  consistência aparecem aqui automaticamente. Quanto mais histórico fechado, mais
                  confiáveis ficam taxa de acerto, drawdown e a matriz de risco.
                </>
              ) : (
                <>
                  Os filtros de data ou a busca por ativo não encontraram operações neste período.
                  Ajuste o intervalo no centro do cabeçalho ou limpe a busca para ver o desempenho
                  completo.
                </>
              )}
            </p>
            <p className="performance-empty__hint">
              Dica: métricas como expectativa em R e risco de ruína ganham sentido com dezenas de
              trades fechados e custos preenchidos com fidelidade.
            </p>
          </div>
        ) : stats ? (
          <div className="bento-grid">
            {/* Top Section: Independent Columns */}
            <div className="stats-top-section">
              <div className="stats-hero-row">
                <StatsKPICards stats={stats} windowLabel={statsWindowShortLabel} />
                <StatsMatrix stats={stats} />
              </div>

              {/* Gráfico de Patrimônio */}
              <div className="bento-card chart-area area-chart" data-kpi-health={curvePerformanceTone}>
                  <div className="bento-card-header">
                    <span className="bento-card-title">Curva de Performance</span>
                    <div
                      className="chart-mode-segment"
                      role="tablist"
                      aria-label="Modo da curva de performance"
                    >
                      <span
                        className="chart-mode-segment__slider"
                        data-mode={chartMode}
                        aria-hidden
                      />
                      <button
                        type="button"
                        role="tab"
                        id="chart-mode-financial"
                        aria-selected={chartMode === 'financial'}
                        aria-controls="chart-mode-panel"
                        className={`chart-mode-segment__btn ${chartMode === 'financial' ? 'is-active' : ''}`}
                        onClick={() => setChartMode('financial')}
                        title="Capital acumulado em reais"
                      >
                        R$
                      </button>
                      <button
                        type="button"
                        role="tab"
                        id="chart-mode-r"
                        aria-selected={chartMode === 'r'}
                        aria-controls="chart-mode-panel"
                        className={`chart-mode-segment__btn ${chartMode === 'r' ? 'is-active' : ''}`}
                        onClick={() => setChartMode('r')}
                        title="R-múltiplos acumulados"
                      >
                        R
                      </button>
                    </div>
                  </div>
                  <div className="chart-container-flex" id="chart-mode-panel" role="tabpanel">
                    {chartMode === 'financial' ? (
                      <EquityChart
                        labels={stats.equityCurve.labels}
                        data={stats.equityCurve.data}
                        drawdownData={stats.equityCurve.drawdownData}
                        datasetLabel="Capital Acumulado"
                        healthTone={curvePerformanceTone}
                      />
                    ) : meetsCoverage(stats.dataCoverage, 'stop') ? (
                      <EquityChart
                        labels={stats.equityCurveR.labels}
                        data={stats.equityCurveR.data}
                        drawdownData={stats.equityCurveR.drawdownData}
                        datasetLabel="R Acumulado"
                        healthTone={curvePerformanceTone}
                      />
                    ) : (
                      <div className="chart-coverage-empty" role="status">
                        <p className="chart-coverage-empty__title">Coletando curva em R</p>
                        <p className="chart-coverage-empty__body">
                          {coverageBlockedMessage(
                            stats.dataCoverage,
                            'stop',
                            'a curva em R-múltiplos'
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
            </div>

            {/* Próximas ações — logo após o “hero” para priorizar revisão sobre densidade */}
            {hasNextActions && (
              <StatsNextActions stats={stats} />
            )}

            {/* Análise Avançada (Colapsável) */}
            <details className="stats-advanced-details">
              <summary className="stats-advanced-summary">
                <span className="stats-advanced-title">Análise Avançada</span>
                <span className="stats-advanced-hint">Direcional e setups</span>
              </summary>
              <div className="stats-advanced-content">
                <div className="bento-card perf-card-v3 stats-advanced-directional">
                  <div className="pc3-header">
                    <span className="bento-card-title">Performance & Consistência</span>
                  </div>
                  <StatsDirectional stats={stats} />
                </div>

                <StatsSetups stats={stats} trades={trades} />
              </div>
            </details>
          </div>
        ) : null}
      </div>

      {hasPerformanceData && (
        <AtlasReportModal
          isOpen={isAtlasModalOpen}
          onClose={() => setIsAtlasModalOpen(false)}
          statsPayload={stats}
        />
      )}

      {hasPerformanceData && <AtlasChat statsContext={stats} />}
    </div>
  )
}

export default StatsPage
