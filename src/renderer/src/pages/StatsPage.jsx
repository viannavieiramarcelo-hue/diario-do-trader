import { useCallback, useState, useEffect, useRef, Suspense, lazy, useMemo } from 'react'
import {
  Wallet,
  TrendingDown,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  ShieldAlert
} from 'lucide-react'

import StatsCard from '../components/StatsCard'
import StatsPageSkeleton from '../components/StatsPageSkeleton'
import {
  calculateAllStatsExtended,
  calculateEquityCurve,
  calculateEquityCurveInR,
  formatCurrency,
  matchDateFilter,
  logger
} from '../utils'

import './StatsPage.css'

const DonutChart = lazy(() => import('../components/DonutChart'))
const EquityChart = lazy(() => import('../components/EquityChart'))

function StatsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState(null)
  const [equityData, setEquityData] = useState({ labels: [], data: [], drawdownData: [] })
  const [equityDataInR, setEquityDataInR] = useState({ labels: [], data: [] })
  const [showEquityInR, setShowEquityInR] = useState(false)
  const [allTrades, setAllTrades] = useState([])
  const [filteredTradesForMemo, setFilteredTradesForMemo] = useState([])

  // Date filter state
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false)
  const [dateRange, setDateRange] = useState('all')
  const [dateStart, setDateStart] = useState('')
  const [dateEnd, setDateEnd] = useState('')

  const dropdownRef = useRef(null)
  const buttonRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        setIsDateDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Handle date preset clicks
  const handleDatePresetClick = (preset) => {
    setDateRange(preset)
    setDateStart('')
    setDateEnd('')
    setIsDateDropdownOpen(false)
  }

  // Handle custom date change
  const handleCustomDateChange = () => {
    if (dateStart || dateEnd) {
      setDateRange('custom')
    }
  }

  const fetchTrades = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const res = await window.api.getTrades()
      if (res.success) {
        setAllTrades(res.data)
      } else {
        throw new Error(res.message)
      }
    } catch (err) {
      logger.error('Erro ao buscar trades:', err)
      setError('Falha ao carregar estatísticas. Verifique o banco de dados.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Filtrar e calcular estatísticas quando trades ou filtros mudarem
  useEffect(() => {
    if (allTrades.length === 0) {
      setFilteredTradesForMemo([])
      return
    }

    const dateFilter = {
      range: dateRange,
      start: dateStart,
      end: dateEnd
    }

    const filteredTrades = allTrades.filter((trade) => matchDateFilter(trade, dateFilter))

    setFilteredTradesForMemo(filteredTrades)
  }, [allTrades, dateRange, dateStart, dateEnd])

  // Memoizar cálculos caros - só recalcula quando filteredTrades mudar
  const calculatedStats = useMemo(() => {
    return calculateAllStatsExtended(filteredTradesForMemo)
  }, [filteredTradesForMemo])

  const equityCurve = useMemo(() => {
    return calculateEquityCurve(filteredTradesForMemo)
  }, [filteredTradesForMemo])

  const equityCurveInR = useMemo(() => {
    return calculateEquityCurveInR(filteredTradesForMemo)
  }, [filteredTradesForMemo])

  useEffect(() => {
    setStats(calculatedStats)
    setEquityData(equityCurve)
    setEquityDataInR(equityCurveInR)
  }, [calculatedStats, equityCurve, equityCurveInR])

  useEffect(() => {
    fetchTrades()
  }, [fetchTrades])

  // Get current filter label
  const getFilterLabel = () => {
    if (dateRange === 'all') return 'Todo o Período'
    if (dateRange === 'today') return 'Hoje'
    if (dateRange === 'week') return 'Esta Semana'
    if (dateRange === 'month') return 'Este Mês'
    if (dateRange === 'custom' && (dateStart || dateEnd)) {
      if (dateStart && dateEnd) return `${dateStart} - ${dateEnd}`
      if (dateStart) return `A partir de ${dateStart}`
      if (dateEnd) return `Até ${dateEnd}`
    }
    return 'Todo o Período'
  }

  // Loading state
  if (isLoading) {
    return <StatsPageSkeleton />
  }

  // Error state
  if (error) {
    return (
      <div className="stats-page-container">
        <div className="stats-error">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p>{error}</p>
        </div>
      </div>
    )
  }

  // Empty state
  if (!stats || stats.winRate.total === 0) {
    return (
      <div className="stats-page-container">
        <header className="app-header">
          <h1>Performance</h1>

          <div className="header-actions">
            <button
              ref={buttonRef}
              className="stats-date-filter"
              onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>{getFilterLabel()}</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ opacity: 0.5 }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {/* Date Dropdown */}
            <div ref={dropdownRef} className={`date-dropdown ${isDateDropdownOpen ? 'show' : ''}`}>
              <button
                className={`date-option ${dateRange === 'all' ? 'selected' : ''}`}
                onClick={() => handleDatePresetClick('all')}
              >
                Todo o Período
              </button>
              <button
                className={`date-option ${dateRange === 'today' ? 'selected' : ''}`}
                onClick={() => handleDatePresetClick('today')}
              >
                Hoje
              </button>
              <button
                className={`date-option ${dateRange === 'week' ? 'selected' : ''}`}
                onClick={() => handleDatePresetClick('week')}
              >
                Esta Semana
              </button>
              <button
                className={`date-option ${dateRange === 'month' ? 'selected' : ''}`}
                onClick={() => handleDatePresetClick('month')}
              >
                Este Mês
              </button>

              <div className="date-custom-inputs">
                <div className="date-field">
                  <label>De:</label>
                  <input
                    type="date"
                    value={dateStart}
                    onChange={(e) => {
                      setDateStart(e.target.value)
                      handleCustomDateChange()
                    }}
                  />
                </div>
                <div className="date-field">
                  <label>Até:</label>
                  <input
                    type="date"
                    value={dateEnd}
                    onChange={(e) => {
                      setDateEnd(e.target.value)
                      handleCustomDateChange()
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="stats-empty">
          <svg
            width="64"
            height="64"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: 'var(--cor-texto-suave)', marginBottom: '24px' }}
          >
            <line x1="12" y1="20" x2="12" y2="10" />
            <line x1="18" y1="20" x2="18" y2="4" />
            <line x1="6" y1="20" x2="6" y2="16" />
          </svg>
          <h2>Nenhuma estatística disponível</h2>
          <p>
            {dateRange !== 'all'
              ? 'Nenhum trade encontrado para o período selecionado. Tente outro filtro.'
              : 'Adicione trades fechados para visualizar suas estatísticas de performance.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="stats-page-container">
      <header className="app-header">
        <h1>Performance</h1>

        <div className="header-actions">
          <button
            ref={buttonRef}
            className="stats-date-filter"
            onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{getFilterLabel()}</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ opacity: 0.5 }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {/* Date Dropdown */}
          <div ref={dropdownRef} className={`date-dropdown ${isDateDropdownOpen ? 'show' : ''}`}>
            <button
              className={`date-option ${dateRange === 'all' ? 'selected' : ''}`}
              onClick={() => handleDatePresetClick('all')}
            >
              Todo o Período
            </button>
            <button
              className={`date-option ${dateRange === 'today' ? 'selected' : ''}`}
              onClick={() => handleDatePresetClick('today')}
            >
              Hoje
            </button>
            <button
              className={`date-option ${dateRange === 'week' ? 'selected' : ''}`}
              onClick={() => handleDatePresetClick('week')}
            >
              Esta Semana
            </button>
            <button
              className={`date-option ${dateRange === 'month' ? 'selected' : ''}`}
              onClick={() => handleDatePresetClick('month')}
            >
              Este Mês
            </button>

            <div className="date-custom-inputs">
              <div className="date-field">
                <label>De:</label>
                <input
                  type="date"
                  value={dateStart}
                  onChange={(e) => {
                    setDateStart(e.target.value)
                    handleCustomDateChange()
                  }}
                />
              </div>
              <div className="date-field">
                <label>Até:</label>
                <input
                  type="date"
                  value={dateEnd}
                  onChange={(e) => {
                    setDateEnd(e.target.value)
                    handleCustomDateChange()
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN DASHBOARD GRID */}
      <div className="stats-dashboard-grid">
        {/* LEFT COLUMN: MAIN CONTENT (CHART ONLY) */}
        <div className="dashboard-main-content">
          {/* KPI STRIP (Redesigned) */}
          <div className="kpi-strip">
            {/* PNL */}
            <div className="kpi-item">
              <div className="kpi-header">
                <Wallet size={20} className="kpi-icon" />
                <span className="kpi-label">Resultado Líquido</span>
              </div>
              <div className="kpi-content">
                <span
                  className={`kpi-main-value ${stats.profitFactor.grossProfit - stats.profitFactor.grossLoss >= 0 ? 'positive' : 'negative'}`}
                >
                  {stats.profitFactor.grossProfit - stats.profitFactor.grossLoss >= 0 ? '+' : ''}
                  {formatCurrency(stats.profitFactor.grossProfit - stats.profitFactor.grossLoss)}
                </span>
                <div className="kpi-footer">
                  <div className="kpi-sub-metric" title="Lucro Bruto">
                    <ArrowUpRight size={14} className="text-success" />
                    <span className="text-success">
                      {formatCurrency(stats.profitFactor.grossProfit)}
                    </span>
                  </div>
                  <div className="kpi-sub-metric" title="Prejuízo Bruto">
                    <ArrowDownRight size={14} className="text-danger" />
                    <span className="text-danger">
                      {formatCurrency(stats.profitFactor.grossLoss)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="kpi-separator"></div>

            {/* Drawdown */}
            <div className="kpi-item">
              <div className="kpi-header">
                <TrendingDown size={20} className="kpi-icon" />
                <span className="kpi-label">Drawdown Máximo</span>
              </div>
              <div className="kpi-content">
                <span className="kpi-main-value negative">-{stats.maxDrawdown.percentage}%</span>
                <div className="kpi-footer">
                  <span className="kpi-sub-text">
                    Queda de {formatCurrency(stats.maxDrawdown.value)}
                  </span>
                </div>
              </div>
            </div>

            <div className="kpi-separator"></div>

            {/* Expectancy & Profit Factor */}
            <div className="kpi-item">
              <div className="kpi-header">
                <Target size={20} className="kpi-icon" />
                <span className="kpi-label">Expectativa</span>
              </div>
              <div className="kpi-content">
                <span
                  className={`kpi-main-value ${stats.expectancyR.value >= 0 ? 'positive' : 'negative'}`}
                >
                  {stats.expectancyR.value >= 0 ? '+' : ''}
                  {stats.expectancyR.value.toFixed(2)}R
                </span>
                <div className="kpi-footer">
                  {(() => {
                    const val = stats.expectancyR.value
                    let label = 'Neutra'
                    let className = 'badge-warning'

                    if (val < 0) {
                      label = 'Negativa'
                      className = 'badge-danger'
                    } else if (val >= 0.6) {
                      label = 'Excelente'
                      className = 'badge-success'
                    } else if (val >= 0.3) {
                      label = 'Boa'
                      className = 'badge-primary'
                    }

                    return <span className={`kpi-badge ${className}`}>{label}</span>
                  })()}
                </div>
              </div>
            </div>
          </div>

          {/* EQUITY CHART (Now at top) */}
          <div className="equity-chart-container" style={{ flex: 1, minHeight: 0 }}>
            <div className="chart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', padding: '0 10px' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--cor-texto-secundario)' }}>
                {showEquityInR ? 'Curva de Equity (R-Multiple)' : 'Curva de Patrimônio (R$)'}
              </h3>
              <button
                className="btn-toggle-chart"
                onClick={() => setShowEquityInR(!showEquityInR)}
                style={{
                  background: 'var(--cor-fundo-input)',
                  border: '1px solid var(--cor-borda)',
                  color: 'var(--cor-texto)',
                  padding: '4px 12px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {showEquityInR ? 'Ver em R$' : 'Ver em R'}
              </button>
            </div>

            {equityData.labels.length > 0 && (
              <Suspense
                fallback={
                  <div className="chart-loading">
                    <div className="spinner"></div>
                    <p>Carregando gráfico...</p>
                  </div>
                }
              >
                <EquityChart
                  labels={showEquityInR ? equityDataInR.labels : equityData.labels}
                  data={showEquityInR ? equityDataInR.data : equityData.data}
                  drawdownData={showEquityInR ? [] : equityData.drawdownData}
                  datasetLabel={showEquityInR ? 'R Acumulado' : 'Capital Acumulado'}
                />
              </Suspense>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: SIDEBAR (WINRATE, RISK METRICS) */}
        <div className="dashboard-sidebar-content">
          {/* Risk Metrics Card (30%) */}
          <StatsCard
            className="risk-card"
            style={{
              flex: 3,
              minHeight: 0,
              padding: '12px 24px 24px 24px',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <h3 className="winrate-header" style={{ marginBottom: '14px' }}>
              <ShieldAlert size={14} /> GESTÃO DE RISCO
            </h3>

            <div
              className="risk-metrics-content"
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-around'
              }}
            >
              {/* Risco de Ruína */}
              <div className="risk-item">
                <div className="risk-info">
                  <span className="risk-label">Risco de Ruína</span>
                  <span className="risk-value">
                    {stats.riskOfRuin.percentage < 1
                      ? '< 1%'
                      : `${stats.riskOfRuin.percentage.toFixed(1)}%`}
                  </span>
                </div>
                <div className="risk-bar-bg">
                  <div
                    className={`risk-bar-fill ${stats.riskOfRuin.percentage < 1
                      ? 'bg-success'
                      : stats.riskOfRuin.percentage < 5
                        ? 'bg-warning'
                        : stats.riskOfRuin.percentage < 10
                          ? 'bg-orange'
                          : 'bg-danger'
                      }`}
                    style={{ width: `${Math.min(stats.riskOfRuin.percentage, 100)}%` }}
                  ></div>
                </div>
                <div className="risk-status">
                  <span
                    className={`risk-badge ${stats.riskOfRuin.percentage < 1
                      ? 'badge-success'
                      : stats.riskOfRuin.percentage < 5
                        ? 'badge-warning'
                        : stats.riskOfRuin.percentage < 10
                          ? 'badge-orange'
                          : 'badge-danger'
                      }`}
                  >
                    {stats.riskOfRuin.percentage < 1
                      ? 'Seguro'
                      : stats.riskOfRuin.percentage < 5
                        ? 'Moderado'
                        : stats.riskOfRuin.percentage < 10
                          ? 'Alto'
                          : 'Crítico'}
                  </span>
                </div>
              </div>

              {/* Razão Ganho/Perda */}
              <div className="risk-item">
                <div className="risk-info">
                  <span className="risk-label">Payoff Ratio</span>
                  <span className="risk-value">{stats.riskReturnRatio.toFixed(2)}</span>
                </div>
                <div className="risk-bar-bg">
                  <div
                    className={`risk-bar-fill ${stats.riskReturnRatio < 0.8
                      ? 'bg-danger'
                      : stats.riskReturnRatio < 1.0
                        ? 'bg-neutral'
                        : stats.riskReturnRatio < 1.5
                          ? 'bg-primary'
                          : 'bg-success'
                      }`}
                    style={{ width: `${Math.min((stats.riskReturnRatio / 3) * 100, 100)}%` }}
                  ></div>
                </div>
                <div className="risk-status">
                  <span
                    className={`risk-badge ${stats.riskReturnRatio < 0.8
                      ? 'badge-danger'
                      : stats.riskReturnRatio < 1.0
                        ? 'badge-neutral'
                        : stats.riskReturnRatio < 1.5
                          ? 'badge-primary'
                          : 'badge-success'
                      }`}
                  >
                    {stats.riskReturnRatio < 0.8
                      ? 'Ruim'
                      : stats.riskReturnRatio < 1.0
                        ? 'Neutro'
                        : stats.riskReturnRatio < 1.5
                          ? 'Bom'
                          : stats.riskReturnRatio < 2.0
                            ? 'Muito Bom'
                            : 'Excelente'}
                  </span>
                </div>
              </div>
            </div>
          </StatsCard>

          {/* Win Rate Card (70%) */}
          <StatsCard className="winrate-card stats-card-winrate">
            <h3 className="winrate-header">
              <TrendingUp size={14} /> EFICIÊNCIA
            </h3>

            <div className="efficiency-content-wrapper">
              {/* Top Section: Donut (Left) + Metrics (Right) */}
              <div className="efficiency-top-section">
                {/* Left: Donut + Chip */}
                <div className="donut-section">
                  <div className="donut-container">
                    <Suspense fallback={<div className="spinner" />}>
                      <DonutChart percentage={stats.winRate.percentage} />
                    </Suspense>
                  </div>
                  <div className="total-trades-pill">Total: {stats.winRate.total} Trades</div>
                </div>

                {/* Right: Avg Metrics (Stacked) */}
                <div className="metrics-section">
                  <div className="winrate-metric-box box-outline winrate-metric-box-horizontal">
                    <span className="winrate-metric-label">MÉDIA GANHO</span>
                    <span className="winrate-metric-value text-success">
                      +{formatCurrency(stats.winRate.avgWin)}
                    </span>
                  </div>
                  <div className="winrate-metric-box box-outline winrate-metric-box-horizontal">
                    <span className="winrate-metric-label">MÉDIA PERDA</span>
                    <span className="winrate-metric-value text-danger">
                      -{formatCurrency(stats.winRate.avgLoss)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom: Full-width Directional Stats */}
              <div className="directional-stats-container directional-stats-container-full">
                {/* Compradores */}
                <div className="directional-row">
                  <div className="directional-header">
                    <span className="directional-label">COMPRADORES</span>
                    <span
                      className={`directional-value ${stats.directionalStats.long.result >= 0 ? 'text-success' : 'text-danger'}`}
                    >
                      {stats.directionalStats.long.result >= 0 ? '+' : ''}
                      {formatCurrency(stats.directionalStats.long.result)}
                    </span>
                  </div>
                  <div className="directional-bar-bg">
                    <div
                      className="directional-bar-fill"
                      style={{
                        width: `${stats.directionalStats.long.count > 0 ? (stats.directionalStats.long.wins / stats.directionalStats.long.count) * 100 : 0}%`
                      }}
                    ></div>
                  </div>
                  <div className="directional-footer">
                    <span>
                      {stats.directionalStats.long.wins} Ganhos |{' '}
                      {stats.directionalStats.long.losses} Perdas
                    </span>
                  </div>
                </div>

                {/* Vendedores */}
                <div className="directional-row">
                  <div className="directional-header">
                    <span className="directional-label">VENDEDORES</span>
                    <span
                      className={`directional-value ${stats.directionalStats.short.result >= 0 ? 'text-success' : 'text-danger'}`}
                    >
                      {stats.directionalStats.short.result >= 0 ? '+' : ''}
                      {formatCurrency(stats.directionalStats.short.result)}
                    </span>
                  </div>
                  <div className="directional-bar-bg">
                    <div
                      className="directional-bar-fill"
                      style={{
                        width: `${stats.directionalStats.short.count > 0 ? (stats.directionalStats.short.wins / stats.directionalStats.short.count) * 100 : 0}%`
                      }}
                    ></div>
                  </div>
                  <div className="directional-footer">
                    <span>
                      {stats.directionalStats.short.wins} Ganhos |{' '}
                      {stats.directionalStats.short.losses} Perdas
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </StatsCard>
        </div>
      </div>
    </div>
  )
}

export default StatsPage
