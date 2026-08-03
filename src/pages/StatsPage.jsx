import { useState, useMemo, useRef } from 'react'
import { useStatsData } from '../hooks/useStatsData'
import { useTrades } from '../hooks/useTrades'
import { useAccountCapital } from '../hooks/useAccountCapital'
import { useStatsPageFilters } from '../hooks/useStatsPageFilters'
import { getCurvePerformanceTone } from '../utils/performanceHealth'
import { meetsCoverage, coverageBlockedMessage } from '../utils/stats/dataCoverage'

import EquityChart from '../components/EquityChart'
import DataFetchError from '../components/DataFetchError'
import StatsFilterBar from '../components/StatsFilterBar'
import StatsKPICards from '../components/StatsKPICards'
import StatsMotor from '../components/StatsMotor'
import StatsDisciplineRisk from '../components/StatsDisciplineRisk'
import StatsSetups from '../components/StatsSetups'
import StatsConsistency from '../components/StatsConsistency'
import StatsTimingChart from '../components/StatsTimingChart'

import StatsNextActions from '../components/StatsNextActions'

import StatsPageSkeleton from '../components/StatsPageSkeleton'
import AtlasReportModal from '../components/AtlasReportModal'
import AtlasChat from '../components/AtlasChat'
import { Sparkles, BarChart3, X as XIcon } from 'lucide-react'
import './StatsPageBento.css'

function StatsPage() {
  const { trades, isLoading: tradesLoading, error: tradesError, refreshTrades } = useTrades()
  const { accountCapital: initialCapital } = useAccountCapital()
  const [chartMode, setChartMode] = useState('financial') // 'financial' | 'r'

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

  const curvePerformanceTone = useMemo(
    () => getCurvePerformanceTone(stats, chartMode),
    [stats, chartMode]
  )

  const assetFilterLabel = filters.search && String(filters.search).trim()

  return (
    <div className="stats-page-container stats-page-container--cockpit">
      <header className="cockpit-header">
        <div className="cockpit-header__brand">
          <h1 className="cockpit-header__title">Cockpit de Performance</h1>
          <p className="cockpit-header__subtitle">
            Visão consolidada de execução e disciplina
          </p>
        </div>

        <div className="cockpit-header__toolbar">
          <StatsFilterBar
            ref={filterBarRef}
            variant="cockpit"
            periodLabel={statsWindowShortLabel || 'Todo o histórico'}
            onFilterChange={handleFilterChange}
            availableAssets={availableAssets}
          />

          {stats ? (
            <span
              className={`cockpit-trades-badge ${isFiltered ? 'cockpit-trades-badge--filtered' : ''}`}
              title={statsWindowLabel}
            >
              <strong>{stats.totalTrades}</strong> Trades
            </span>
          ) : null}

          {hasPerformanceData ? (
            <button
              type="button"
              className="cockpit-atlas-btn"
              onClick={() => setIsAtlasModalOpen(true)}
              title="Resumo inteligente com base nas suas métricas e operações registradas."
            >
              <span className="cockpit-atlas-btn__glyph" aria-hidden>
                <Sparkles size={13} strokeWidth={2.25} />
              </span>
              <span className="cockpit-atlas-btn__copy">
                <span className="cockpit-atlas-btn__brand">ATLAS</span>
                <span className="cockpit-atlas-btn__label">Gerar revisão</span>
              </span>
            </button>
          ) : null}
        </div>
      </header>

      {assetFilterLabel ? (
        <div className="cockpit-active-filters">
          <span
            className="stats-asset-chip"
            title={`Filtrando por ${assetFilterLabel}. Clique no × para remover.`}
          >
            <span className="stats-asset-chip__label">{assetFilterLabel}</span>
            <button
              type="button"
              className="stats-asset-chip__remove"
              onClick={() => filterBarRef.current?.clearAsset()}
              aria-label={`Remover filtro de ativo ${assetFilterLabel}`}
            >
              <XIcon size={12} aria-hidden />
            </button>
          </span>
        </div>
      ) : null}

      <div className="stats-content stats-content--cockpit">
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
                  confiáveis ficam taxa de acerto, expectativa e o motor de execução.
                </>
              ) : (
                <>
                  Os filtros de data ou a busca por ativo não encontraram operações neste período.
                  Ajuste o intervalo no cabeçalho ou limpe a busca para ver o desempenho completo.
                </>
              )}
            </p>
            <p className="performance-empty__hint">
              Dica: métricas como expectativa em R e risco de ruína ganham sentido com dezenas de
              trades fechados e custos preenchidos com fidelidade.
            </p>
          </div>
        ) : stats ? (
          <div className="cockpit-grid">
            {/* Slot: Alertas = Próximas ações (bento cards); some se não houver ações */}
            <div className="cockpit-slot cockpit-slot--alerts">
              <StatsNextActions stats={stats} />
            </div>

            {/* Slot: Hero — Resultado | Curva */}
            <section className="cockpit-slot cockpit-slot--hero" aria-label="Resultado e curva de capital">
              <div className="cockpit-hero">
                <div className="cockpit-hero__result">
                  <StatsKPICards
                    stats={stats}
                    windowLabel={statsWindowShortLabel}
                    variant="net"
                  />
                </div>

                <div
                  className="bento-card chart-area cockpit-hero__curve"
                  data-kpi-health={curvePerformanceTone}
                >
                  <div className="bento-card-header">
                    <span className="bento-card-title">Curva de Capital</span>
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
                        grossData={stats.equityCurve.grossData}
                        datasetLabel="Líquido"
                        grossLabel="Bruto"
                        showDrawdown={false}
                        healthTone={curvePerformanceTone}
                      />
                    ) : meetsCoverage(stats.dataCoverage, 'stop') ? (
                      <EquityChart
                        labels={stats.equityCurveR.labels}
                        data={stats.equityCurveR.data}
                        drawdownData={stats.equityCurveR.drawdownData}
                        datasetLabel="R Acumulado"
                        showDrawdown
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
            </section>

            {/* Slot: Triade — Motor | Setups | Disciplina */}
            <section className="cockpit-slot cockpit-slot--triad" aria-label="Sistema, setups e disciplina">
              <div className="cockpit-triad">
                <div className="cockpit-triad__motor">
                  <StatsMotor stats={stats} />
                </div>

                <div className="cockpit-triad__setups">
                  <StatsSetups stats={stats} trades={tradesForStats} />
                </div>

                <div className="cockpit-triad__discipline">
                  <StatsDisciplineRisk
                    stats={stats}
                    trades={trades}
                    accountCapital={initialCapital}
                  />
                </div>
              </div>
            </section>

            {/* Slot: Performance & Consistência */}
            <section
              className="cockpit-slot cockpit-slot--consistency"
              aria-label="Performance e consistência"
            >
              <StatsConsistency stats={stats} />
            </section>

            {/* Slot: Timing — Hora / Dia da Semana */}
            <section className="cockpit-slot cockpit-slot--timing" aria-label="Resultado por horário">
              <StatsTimingChart stats={stats} />
            </section>
          </div>
        ) : null}
      </div>

      {hasPerformanceData && (
        <AtlasReportModal
          isOpen={isAtlasModalOpen}
          onClose={() => setIsAtlasModalOpen(false)}
          statsPayload={stats}
          windowLabel={statsWindowLabel}
          windowShortLabel={statsWindowShortLabel}
        />
      )}

      {hasPerformanceData && <AtlasChat statsContext={stats} />}
    </div>
  )
}

export default StatsPage
