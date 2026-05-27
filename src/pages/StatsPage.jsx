import { useState, useMemo, useRef } from 'react'
import { useStatsData } from '../hooks/useStatsData'
import { useTrades } from '../hooks/useTrades'
import { useAccountCapital } from '../hooks/useAccountCapital'
import { useStatsPageFilters } from '../hooks/useStatsPageFilters'
import { buildNextActions } from '../utils/math/index'

import EquityChart from '../components/EquityChart'
import DataFetchError from '../components/DataFetchError'
import StatsFilterBar from '../components/StatsFilterBar'
import StatsKPICards from '../components/StatsKPICards'
import StatsMatrix from '../components/StatsMatrix'
import StatsDirectional from '../components/StatsDirectional'
import StatsSetups from '../components/StatsSetups'
import StatsExecution from '../components/StatsExecution'
import StatsBehavioral from '../components/StatsBehavioral'
import StatsTiming from '../components/StatsTiming'
import StatsNextActions from '../components/StatsNextActions'
import StatsReviewChip from '../components/StatsReviewChip'
import HidableStatsSection from '../components/HidableStatsSection'
import useStatsHiddenCards from '../hooks/useStatsHiddenCards'
import StatsInstitutionalPanel from '../components/StatsInstitutionalPanel'
import StatsPageSkeleton from '../components/StatsPageSkeleton'
import AtlasReportModal from '../components/AtlasReportModal'
import AtlasChat from '../components/AtlasChat'
import HeaderTodayKpi from '../components/HeaderTodayKpi'
import { Sparkles, CalendarRange, BarChart3, GitCompare, X as XIcon } from 'lucide-react'
import './StatsPageBento.css'

function StatsPage() {
  const { trades, isLoading: tradesLoading, error: tradesError, refreshTrades } = useTrades()
  const { accountCapital: initialCapital } = useAccountCapital()
  const [chartMode, setChartMode] = useState('financial') // 'financial' | 'r'

  // P2.3 — esconder cards individualmente, persistido em userPreferences
  const { isHidden, hide, clearAll, hidden } = useStatsHiddenCards()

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
    periodDeltas,
    previousStats,
    compareToPrevious,
    setCompareToPrevious,
    compareSupported,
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

  return (
    <div className="stats-page-container">
      <header className="app-header stats-page-header">
        {/* CONTEXT (esquerda) — "o que estou vendo agora":
            heads-up intraday → janela ativa → filtro de ativo → toggle de comparação.
            Tudo que descreve o estado da query atual. */}
        <div className="stats-page-header__context">
          {trades.length > 0 && (
            <HeaderTodayKpi
              pnl={periodDeltas.today.pnl}
              trades={periodDeltas.today.trades}
              prevPnl={periodDeltas.today.prevPnl}
            />
          )}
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
              {stats.winRate && stats.totalTrades > 0 ? (
                <>
                  <span className="stats-window-chip__sep" aria-hidden />
                  <span
                    className="stats-window-chip__wl"
                    aria-label={`${stats.winRate.wins} ganhos e ${stats.winRate.losses} perdas`}
                  >
                    <span className="stats-window-chip__wl-wins">
                      <span
                        className="stats-window-chip__dot stats-window-chip__dot--win"
                        aria-hidden
                      />
                      {stats.winRate.wins}
                    </span>
                    <span className="stats-window-chip__wl-losses">
                      <span
                        className="stats-window-chip__dot stats-window-chip__dot--loss"
                        aria-hidden
                      />
                      {stats.winRate.losses}
                    </span>
                  </span>
                </>
              ) : null}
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
          {/* P2.2 — toggle "vs período anterior" gruda no chip da janela porque
              é dependente dele (não faz sentido em "todo histórico"). */}
          {hasPerformanceData && compareSupported && (
            <button
              type="button"
              className={`stats-compare-toggle ${compareToPrevious ? 'stats-compare-toggle--on' : ''}`}
              onClick={() => setCompareToPrevious((v) => !v)}
              title={
                compareToPrevious
                  ? `Comparando com o período anterior${previousStats?.rangeLabel ? ` (${previousStats.rangeLabel})` : ''}. Clique para desligar.`
                  : 'Compara o recorte atual com o período do mesmo tamanho imediatamente anterior.'
              }
              aria-pressed={compareToPrevious}
            >
              <GitCompare size={13} aria-hidden />
              vs anterior
            </button>
          )}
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

        {/* CONTROLS (direita) — chip de revisão + ATLAS secundário + utilitário Restaurar */}
        <div className="stats-page-header__controls">
          {hasPerformanceData && (
            <div
              className="stats-header-review-group"
              role="region"
              aria-label="Revisão da performance e ATLAS"
            >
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
          {hasPerformanceData && hidden.length > 0 && (
            <div className="stats-restore-chip" title="Cards ocultados nesta página">
              <span>
                <span className="stats-restore-chip__count">{hidden.length}</span>{' '}
                {hidden.length === 1 ? 'card oculto' : 'cards ocultos'}
              </span>
              <button
                type="button"
                className="stats-restore-chip__btn"
                onClick={clearAll}
                aria-label="Restaurar todos os cards ocultos"
                title="Voltar a exibir todos os cards ocultos"
              >
                Restaurar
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
              {/* Left Column: Small KPIs + Chart */}
              <div className="stats-left-col">
                <StatsKPICards
                  stats={stats}
                  periodDeltas={periodDeltas}
                  previousStats={previousStats}
                />

                {/* Gráfico de Patrimônio */}
                <div className="bento-card chart-area area-chart">
                  <div className="bento-card-header">
                    <span className="bento-card-title">Curva de Patrimônio</span>
                    <div className="chart-controls">
                      <button
                        className={`chart-toggle-btn ${chartMode === 'financial' ? 'active' : ''}`}
                        onClick={() => setChartMode('financial')}
                      >
                        FINANCEIRO (R$)
                      </button>
                      <button
                        className={`chart-toggle-btn ${chartMode === 'r' ? 'active' : ''}`}
                        onClick={() => setChartMode('r')}
                      >
                        MÚLTIPLOS (R)
                      </button>
                    </div>
                  </div>
                  <div className="chart-container-flex">
                    {chartMode === 'financial' ? (
                      <EquityChart
                        labels={stats.equityCurve.labels}
                        data={stats.equityCurve.data}
                        drawdownData={stats.equityCurve.drawdownData}
                        datasetLabel="Capital Acumulado"
                      />
                    ) : (
                      <EquityChart
                        labels={stats.equityCurveR.labels}
                        data={stats.equityCurveR.data}
                        drawdownData={stats.equityCurveR.drawdownData}
                        datasetLabel="R Acumulado"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Large KPI + Matrix */}
              <div className="stats-right-col">
                {/* Performance & Consistency Card V3 */}
                <div className="bento-card perf-card-v3">
                  <div className="pc3-header">
                    <span className="bento-card-title">Performance & Consistência</span>
                  </div>

                  {/* Expanded Content: Directional Stats & Streaks */}
                  <StatsDirectional stats={stats} />
                </div>

                {/* Matrix 3x3 */}
                <StatsMatrix stats={stats} />
              </div>
            </div>

            {/* Próximas ações — logo após o “hero” para priorizar revisão sobre densidade */}
            {!isHidden('next-actions') && hasNextActions && (
              <HidableStatsSection id="next-actions" label="Próximas Ações" onHide={hide}>
                <StatsNextActions stats={stats} />
              </HidableStatsSection>
            )}

            {/* Estatísticas por Setup - Full Width */}
            {!isHidden('setups') && (
              <HidableStatsSection id="setups" label="Ranking de Setups" onHide={hide}>
                <StatsSetups stats={stats} />
              </HidableStatsSection>
            )}

            {/* Execução: MFE/MAE + razão + eficiência (P1.5) */}
            {!isHidden('execution') && (
              <HidableStatsSection id="execution" label="Execução (MFE/MAE)" onHide={hide}>
                <StatsExecution stats={stats} />
              </HidableStatsSection>
            )}

            {!isHidden('institutional') && (
              <HidableStatsSection id="institutional" label="Métricas Institucionais" onHide={hide}>
                <StatsInstitutionalPanel stats={stats} windowLabel={statsWindowLabel} />
              </HidableStatsSection>
            )}

            {/* Estatísticas Comportamentais - Full Width (Flex) */}
            {!isHidden('behavioral') && (
              <HidableStatsSection id="behavioral" label="Comportamental" onHide={hide}>
                <StatsBehavioral stats={stats} />
              </HidableStatsSection>
            )}

            {/* Timing & Excursions - Full Width */}
            {!isHidden('timing') && (
              <HidableStatsSection id="timing" label="Heatmap Dia × Hora" onHide={hide}>
                <StatsTiming stats={stats} />
              </HidableStatsSection>
            )}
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
