import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useStatsData } from '../hooks/useStatsData'
import { logger } from '../utils'
import { useTrades } from '../hooks/useTrades'
import {
  calculateTradeResult,
  calculateMaxDrawdown,
  calculateWinRate,
  buildNextActions
} from '../utils/math/index'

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
  const [initialCapital, setInitialCapital] = useState(0)
  const [chartMode, setChartMode] = useState('financial') // 'financial' | 'r'
  const [compareToPrevious, setCompareToPrevious] = useState(false) // P2.2

  // P2.3 — esconder cards individualmente, persistido em userPreferences
  const { isHidden, hide, clearAll, hidden } = useStatsHiddenCards()

  // H1.1/H1.3 — ref para que os chips do header consigam abrir o range picker
  // e limpar o filtro de ativo sem duplicar o estado dos filtros.
  const filterBarRef = useRef(null)
  const [filters, setFilters] = useState({
    search: '',
    date: { range: 'all', start: null, end: null }
  })
  const [isAtlasModalOpen, setIsAtlasModalOpen] = useState(false)

  const fetchInitialCapital = useCallback(async () => {
    try {
      const res = await window.api.settings.get('account_capital')
      if (res && res.data != null) {
        setInitialCapital(parseFloat(res.data) || 0)
      }
    } catch (error) {
      logger.warn('StatsPage: capital inicial indisponível', error)
    }
  }, [])

  useEffect(() => {
    void fetchInitialCapital()
  }, [fetchInitialCapital])

  // Handler para mudanças no filtro
  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters)
  }, [])

  // Filtrar trades por ativo (busca)
  const tradesFilteredByAsset = useMemo(() => {
    if (!filters.search) return trades
    const searchLower = filters.search.toLowerCase()
    return trades.filter((trade) => trade.ativo?.toLowerCase().includes(searchLower))
  }, [trades, filters.search])

  // Memoize dateFilter para passar ao hook
  const dateFilterKey = JSON.stringify(filters.date)
  const memoizedDateFilter = useMemo(
    () => filters.date,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateFilterKey]
  )

  const statsWindowLabel = useMemo(() => {
    const { range, start, end } = filters.date || {}
    let base
    switch (range) {
      case 'today':
        base = 'Janela: hoje (data de entrada).'
        break
      case 'week':
        base = 'Janela: semana corrente (domingo até hoje, data de entrada).'
        break
      case 'month':
        base = 'Janela: mês corrente (data de entrada).'
        break
      case 'custom':
        if (start && end) base = `Janela: de ${start} até ${end} (data de entrada).`
        else if (start) base = `Janela: a partir de ${start} (data de entrada).`
        else if (end) base = `Janela: até ${end} (data de entrada).`
        else
          base =
            'Janela: intervalo personalizado incompleto — todo o histórico no recorte de ativo.'
        break
      default:
        base = 'Janela: todo o histórico (data de entrada, com filtros aplicados).'
    }
    const suffix =
      filters.search && String(filters.search).trim()
        ? ` Ativo filtrado: ${String(filters.search).trim()}.`
        : ''
    return base + suffix
  }, [filters.date, filters.search])

  // Label compacta para o chip persistente do header
  const statsWindowShortLabel = useMemo(() => {
    const { range, start, end } = filters.date || {}
    const fmt = (iso) => {
      if (!iso) return ''
      const [y, m, d] = String(iso).split('-')
      return d && m && y ? `${d}/${m}` : iso
    }
    switch (range) {
      case 'today':
        return 'Hoje'
      case 'week':
        return 'Esta semana'
      case 'month':
        return 'Este mês'
      case 'custom':
        if (start && end) return `${fmt(start)}–${fmt(end)}`
        if (start) return `A partir de ${fmt(start)}`
        if (end) return `Até ${fmt(end)}`
        return 'Período custom'
      default:
        return 'Todo o histórico'
    }
  }, [filters.date])

  const isFiltered =
    (filters.date && filters.date.range && filters.date.range !== 'all') ||
    Boolean(filters.search && String(filters.search).trim())

  /**
   * Deltas de P&L por janela rolante (Hoje / 7d / 30d) para o Hero KPI.
   * Inclui também o período anterior do mesmo tamanho (para Δ%) e o
   * P&L diário acumulado dos últimos 30 dias (para sparkline da strip).
   *
   * Independente do filtro de data ativo — sempre mostra contexto recente.
   * Respeita o filtro de ativo porque usa tradesFilteredByAsset.
   */
  const periodDeltas = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now)
    startOfToday.setHours(0, 0, 0, 0)
    const startOfTomorrow = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000)
    const ms = (days) => days * 24 * 60 * 60 * 1000

    // Janelas atuais (inclusivas até agora)
    const start7d = new Date(startOfToday.getTime() - ms(6))
    const start30d = new Date(startOfToday.getTime() - ms(29))

    // Janelas anteriores (mesmo tamanho, imediatamente antes)
    const startYesterday = new Date(startOfToday.getTime() - ms(1))
    const startPrev7d = new Date(start7d.getTime() - ms(7))
    const startPrev30d = new Date(start30d.getTime() - ms(30))

    const buckets = {
      today: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
      d7: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
      d30: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 }
    }

    // P&L diário dos últimos 30 dias para sparkline (index 0 = 29d atrás, 29 = hoje)
    const dailyPnl = new Array(30).fill(0)

    for (const trade of tradesFilteredByAsset) {
      const dt = (trade.datetime_entrada || '').replace(' ', 'T')
      if (!dt) continue
      const tradeDate = new Date(dt)
      if (isNaN(tradeDate.getTime())) continue
      const res = calculateTradeResult(trade)
      if (!res.isFechado) continue
      const liquido = res.liquido

      // Janelas atuais
      if (tradeDate >= startOfToday && tradeDate < startOfTomorrow) {
        buckets.today.pnl += liquido
        buckets.today.trades += 1
      }
      if (tradeDate >= start7d) {
        buckets.d7.pnl += liquido
        buckets.d7.trades += 1
      }
      if (tradeDate >= start30d) {
        buckets.d30.pnl += liquido
        buckets.d30.trades += 1
      }

      // Período anterior (imediatamente antes da janela atual)
      if (tradeDate >= startYesterday && tradeDate < startOfToday) {
        buckets.today.prevPnl += liquido
        buckets.today.prevTrades += 1
      }
      if (tradeDate >= startPrev7d && tradeDate < start7d) {
        buckets.d7.prevPnl += liquido
        buckets.d7.prevTrades += 1
      }
      if (tradeDate >= startPrev30d && tradeDate < start30d) {
        buckets.d30.prevPnl += liquido
        buckets.d30.prevTrades += 1
      }

      // Sparkline: bucket diário nos últimos 30 dias
      const dayDiff = Math.floor((startOfToday.getTime() - tradeDate.getTime()) / ms(1))
      if (dayDiff >= 0 && dayDiff < 30) {
        const sparkIdx = 29 - dayDiff
        dailyPnl[sparkIdx] += liquido
      } else if (dayDiff < 0 && tradeDate < startOfTomorrow) {
        // trade de hoje (dayDiff = -0 ou pequeno negativo): coloca em 29
        dailyPnl[29] += liquido
      }
    }

    // Acumula para sparkline (curva monotônica de equity dos 30 dias)
    const sparkline = []
    let running = 0
    for (let i = 0; i < 30; i++) {
      running += dailyPnl[i]
      sparkline.push(running)
    }

    return { ...buckets, sparkline }
  }, [tradesFilteredByAsset])

  /**
   * P2.2 — Comparativo "vs período anterior".
   *
   * Quando ativado e a janela atual é determinada (week/month/today/custom completo),
   * calcula um sumário reduzido para o período do mesmo tamanho imediatamente
   * anterior. Devolve `null` em "todo o histórico" ou quando o usuário desligou.
   *
   * Mês: a janela "atual" nos KPIs é o mês civil **parcial** (do dia 1 até agora).
   * O comparativo usa exatamente essa duração (ms) no intervalo imediatamente anterior
   * ao dia 1 — não o mês anterior inteiro, para não comparar 15 dias com 31.
   *
   * Não substitui o `useStatsData` — produz apenas o que o `StatsKPICards` precisa
   * para exibir deltas: netResult, totalTrades, winRate, maxDrawdown.percentage.
   */
  const previousStats = useMemo(() => {
    if (!compareToPrevious) return null
    if (!Array.isArray(tradesFilteredByAsset) || tradesFilteredByAsset.length === 0) return null

    const range = filters.date?.range
    const start = filters.date?.start
    const end = filters.date?.end

    const now = new Date()
    let prevFrom
    let prevTo

    if (range === 'today') {
      const from = new Date(now)
      from.setHours(0, 0, 0, 0)
      const to = new Date(from.getTime() + 24 * 60 * 60 * 1000)
      const duration = to.getTime() - from.getTime()
      if (duration <= 0) return null
      prevFrom = new Date(from.getTime() - duration)
      prevTo = new Date(from.getTime())
    } else if (range === 'week') {
      const today = new Date(now)
      today.setHours(0, 0, 0, 0)
      const dow = today.getDay()
      const from = new Date(today.getTime() - dow * 24 * 60 * 60 * 1000)
      const to = new Date(today.getTime() + 24 * 60 * 60 * 1000)
      const duration = to.getTime() - from.getTime()
      if (duration <= 0) return null
      prevFrom = new Date(from.getTime() - duration)
      prevTo = new Date(from.getTime())
    } else if (range === 'month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      monthStart.setHours(0, 0, 0, 0)
      const elapsed = now.getTime() - monthStart.getTime()
      if (elapsed <= 0) return null
      prevFrom = new Date(monthStart.getTime() - elapsed)
      prevTo = monthStart
    } else if (range === 'custom' && start && end) {
      const from = new Date(`${start}T00:00:00`)
      const to = new Date(`${end}T23:59:59`)
      if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null
      const duration = to.getTime() - from.getTime()
      if (duration <= 0) return null
      prevFrom = new Date(from.getTime() - duration)
      prevTo = new Date(from.getTime())
    } else {
      // 'all' ou custom incompleto — sem comparativo
      return null
    }

    const prevTrades = []
    for (const trade of tradesFilteredByAsset) {
      const dt = (trade.datetime_entrada || '').replace(' ', 'T')
      if (!dt) continue
      const d = new Date(dt)
      if (Number.isNaN(d.getTime())) continue
      if (d >= prevFrom && d < prevTo) {
        prevTrades.push(trade)
      }
    }

    if (prevTrades.length === 0) {
      return {
        totalTrades: 0,
        netResult: 0,
        winRate: { percentage: 0, wins: 0, losses: 0 },
        maxDrawdown: { percentage: 0, value: 0 },
        rangeLabel: `${prevFrom.toLocaleDateString('pt-BR')}–${prevTo.toLocaleDateString('pt-BR')}`,
        isEmpty: true
      }
    }

    let netResult = 0
    for (const t of prevTrades) {
      const r = calculateTradeResult(t)
      if (r.isFechado) netResult += r.liquido
    }

    return {
      totalTrades: prevTrades.length,
      netResult,
      winRate: calculateWinRate(prevTrades),
      maxDrawdown: calculateMaxDrawdown(prevTrades),
      rangeLabel: `${prevFrom.toLocaleDateString('pt-BR')}–${prevTo.toLocaleDateString('pt-BR')}`,
      isEmpty: false
    }
  }, [compareToPrevious, filters.date, tradesFilteredByAsset])

  const compareSupported = useMemo(() => {
    const range = filters.date?.range
    if (range === 'today' || range === 'week' || range === 'month') return true
    if (range === 'custom' && filters.date?.start && filters.date?.end) return true
    return false
  }, [filters.date])

  // H0.2: ao perder suporte (ex.: usuário volta para "Todo o histórico"), garante
  // que o estado interno acompanhe o sumiço visual do toggle.
  useEffect(() => {
    if (!compareSupported && compareToPrevious) {
      setCompareToPrevious(false)
    }
  }, [compareSupported, compareToPrevious])

  const tradesForStats = tradesError ? [] : tradesFilteredByAsset

  const { stats, isLoading: isStatsLoading } = useStatsData(
    tradesForStats,
    memoizedDateFilter,
    initialCapital
  )
  const isLoading = tradesLoading || isStatsLoading

  // Calcular lista de ativos disponíveis com contagem
  const availableAssets = useMemo(() => {
    const assetCounts = {}
    trades.forEach((trade) => {
      if (trade.ativo) {
        assetCounts[trade.ativo] = (assetCounts[trade.ativo] || 0) + 1
      }
    })
    return Object.entries(assetCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [trades])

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
                <StatsKPICards stats={stats} periodDeltas={periodDeltas} previousStats={previousStats} />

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
                    {chartMode === 'r' && (
                      <p className="chart-r-dd-note">
                        Linha cinza: drawdown em R desde o pico da curva acumulada (mesma ideia que
                        em R$).
                      </p>
                    )}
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
              <HidableStatsSection
                id="institutional"
                label="Métricas Institucionais"
                onHide={hide}
              >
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
