import { useState, useEffect, useMemo, useCallback } from 'react'
import { useStatsData } from '../hooks/useStatsData'

import EquityChart from '../components/EquityChart'
import StatsFilterBar from '../components/StatsFilterBar'
import StatsKPICards from '../components/StatsKPICards'
import StatsMatrix from '../components/StatsMatrix'
import StatsDirectional from '../components/StatsDirectional'
import StatsSetups from '../components/StatsSetups'
import StatsPageSkeleton from '../components/StatsPageSkeleton'
import './StatsPageBento.css'

function StatsPage() {
  const [trades, setTrades] = useState([])
  const [isLoadingTrades, setIsLoadingTrades] = useState(true)
  const [chartMode, setChartMode] = useState('financial') // 'financial' | 'r'
  const [filters, setFilters] = useState({
    search: '',
    date: { range: 'all', start: null, end: null }
  })

  // Fetch trades on mount
  useEffect(() => {
    const fetchTrades = async () => {
      try {
        const res = await window.api.getTrades()
        if (res.success) {
          setTrades(res.data)
        }
      } catch (error) {
        console.error('Erro ao buscar trades:', error)
      } finally {
        setIsLoadingTrades(false)
      }
    }

    fetchTrades()
  }, [])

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

  const { stats, isLoading: isStatsLoading } = useStatsData(
    tradesFilteredByAsset,
    memoizedDateFilter
  )
  const isLoading = isLoadingTrades || isStatsLoading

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

  return (
    <div className="stats-page-container">
      <header className="app-header">
        <h1>Performance</h1>
        <StatsFilterBar onFilterChange={handleFilterChange} availableAssets={availableAssets} />
      </header>

      {/* Content Area */}
      <div className="stats-content">
        {isLoading ? (
          <StatsPageSkeleton />
        ) : stats ? (
          <div className="bento-grid">
            {/* Top Section: Independent Columns */}
            <div className="stats-top-section">
              {/* Left Column: Small KPIs + Chart */}
              <div className="stats-left-col">
                <StatsKPICards stats={stats} />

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
                        drawdownData={Array(stats.equityCurveR.data.length).fill(0)} // No drawdown data for R curve yet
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

            {/* Estatísticas por Setup - Full Width */}
            <StatsSetups stats={stats} />
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default StatsPage
