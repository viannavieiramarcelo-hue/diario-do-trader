import { useState, useEffect, useRef, useMemo } from 'react'
import PropTypes from 'prop-types'
import './FilterBar.css'

const DEFAULT_UI_FILTERS = {
  selectedAsset: 'all',
  selectedSetup: 'all',
  activeTab: 'all',
  dateRange: 'all',
  dateStart: '',
  dateEnd: '',
  onlyFavorites: false,
  isDateDropdownOpen: false,
  isAssetDropdownOpen: false,
  isSetupDropdownOpen: false
}

function mapPresetToUi(preset) {
  if (!preset) return {}
  const next = {}
  if (preset.selectedAsset) {
    next.selectedAsset = preset.selectedAsset
  }
  if (preset.selectedSetup || preset.setup) {
    next.selectedSetup = preset.selectedSetup || preset.setup
  }
  if (preset.status) next.activeTab = preset.status
  if (preset.date) {
    next.dateRange = preset.date.range ?? 'all'
    next.dateStart = preset.date.start ?? ''
    next.dateEnd = preset.date.end ?? ''
  }
  if (typeof preset.onlyFavorites === 'boolean') {
    next.onlyFavorites = preset.onlyFavorites
  }
  return next
}

const FilterBar = ({
  onFilterChange,
  availableAssets = [],
  availableSetups = [],
  filteredCount = 0,
  totalTradeCount = 0,
  filtersActive = false,
  loading = false,
  filterPresetVersion = 0,
  filterPreset = null
}) => {
  const [filters, setFilters] = useState(DEFAULT_UI_FILTERS)

  const dateDropdownRef = useRef(null)
  const dateButtonRef = useRef(null)
  const assetDropdownRef = useRef(null)
  const assetButtonRef = useRef(null)
  const setupDropdownRef = useRef(null)
  const setupButtonRef = useRef(null)
  const tablistRef = useRef(null)

  // Fechar dropdowns ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dateDropdownRef.current &&
        !dateDropdownRef.current.contains(event.target) &&
        dateButtonRef.current &&
        !dateButtonRef.current.contains(event.target)
      ) {
        setFilters((prev) => ({ ...prev, isDateDropdownOpen: false }))
      }
      if (
        assetDropdownRef.current &&
        !assetDropdownRef.current.contains(event.target) &&
        assetButtonRef.current &&
        !assetButtonRef.current.contains(event.target)
      ) {
        setFilters((prev) => ({ ...prev, isAssetDropdownOpen: false }))
      }
      if (
        setupDropdownRef.current &&
        !setupDropdownRef.current.contains(event.target) &&
        setupButtonRef.current &&
        !setupButtonRef.current.contains(event.target)
      ) {
        setFilters((prev) => ({ ...prev, isSetupDropdownOpen: false }))
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (!filterPresetVersion) return
    setFilters({
      ...DEFAULT_UI_FILTERS,
      ...mapPresetToUi(filterPreset),
      isDateDropdownOpen: false,
      isAssetDropdownOpen: false,
      isSetupDropdownOpen: false
    })
  }, [filterPresetVersion, filterPreset])

  useEffect(() => {
    onFilterChange({
      asset: filters.selectedAsset === 'all' ? '' : filters.selectedAsset,
      setup: filters.selectedSetup === 'all' ? '' : filters.selectedSetup,
      status: filters.activeTab,
      date: {
        range: filters.dateRange,
        start: filters.dateStart,
        end: filters.dateEnd
      },
      onlyFavorites: filters.onlyFavorites
    })
  }, [
    filters.selectedAsset,
    filters.selectedSetup,
    filters.activeTab,
    filters.dateRange,
    filters.dateStart,
    filters.dateEnd,
    filters.onlyFavorites,
    onFilterChange
  ])

  const handleAssetSelect = (asset) => {
    setFilters((prev) => ({
      ...prev,
      selectedAsset: asset,
      isAssetDropdownOpen: false
    }))
  }

  const handleSetupSelect = (setup) => {
    setFilters((prev) => ({
      ...prev,
      selectedSetup: setup,
      isSetupDropdownOpen: false
    }))
  }

  const handleTabClick = (tab) => {
    setFilters((prev) => ({ ...prev, activeTab: tab }))
  }

  const handleDatePresetClick = (preset) => {
    setFilters((prev) => ({ ...prev, dateRange: preset, dateStart: '', dateEnd: '' }))
  }

  const isDateFilterActive = filters.dateRange !== 'all'
  const isAssetFilterActive = filters.selectedAsset !== 'all'
  const isSetupFilterActive = filters.selectedSetup !== 'all'

  const summaryParts = useMemo(() => {
    if (totalTradeCount <= 0) return null
    const n = filteredCount
    const m = totalTradeCount
    if (n === m && !filtersActive) {
      return `${m} ${m === 1 ? 'trade' : 'trades'}`
    }
    return `${n} de ${m} ${m === 1 ? 'trade' : 'trades'}`
  }, [filteredCount, totalTradeCount, filtersActive])

  const assetButtonLabel =
    filters.selectedAsset === 'all'
      ? 'Abrir lista de ativos'
      : `Ativo selecionado: ${filters.selectedAsset}`

  const assetAriaLabel = `${assetButtonLabel}. ${totalTradeCount} ${totalTradeCount === 1 ? 'trade no diário' : 'trades no diário'}. Lista atual: ${filteredCount} ${filteredCount === 1 ? 'trade visível' : 'trades visíveis'}.`

  const setupButtonLabel =
    filters.selectedSetup === 'all'
      ? 'Abrir lista de setups'
      : `Setup selecionado: ${filters.selectedSetup}`

  const setupAriaLabel = `${setupButtonLabel}. ${totalTradeCount} ${totalTradeCount === 1 ? 'trade no diário' : 'trades no diário'}. Lista atual: ${filteredCount} ${filteredCount === 1 ? 'trade visível' : 'trades visíveis'}.`

  const statusTabs = [
    { id: 'all', label: 'Todos', dataFilter: 'all', title: undefined },
    {
      id: 'gain',
      label: 'Ganhadores',
      dataFilter: 'gain',
      title: 'Apenas trades encerrados com resultado positivo'
    },
    {
      id: 'loss',
      label: 'Perdedores',
      dataFilter: 'loss',
      title: 'Apenas trades encerrados com resultado negativo'
    },
    {
      id: 'open',
      label: 'Abertos',
      dataFilter: 'open',
      title: 'Trades ainda sem encerramento completo no diário'
    }
  ]

  const onTabKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const ids = statusTabs.map((t) => t.id)
    const i = ids.indexOf(filters.activeTab)
    if (i < 0) return
    const next =
      e.key === 'ArrowRight'
        ? ids[(i + 1) % ids.length]
        : ids[(i - 1 + ids.length) % ids.length]
    handleTabClick(next)
    requestAnimationFrame(() => {
      const root = tablistRef.current
      if (!root) return
      const btn = root.querySelector(`[data-tab-id="${next}"]`)
      if (btn && typeof btn.focus === 'function') btn.focus()
    })
  }

  return (
    <div
      className={`filter-bar-row ${loading ? 'filter-bar-row--loading' : ''}`}
      aria-busy={loading}
    >
      <div
        className={`filter-capsule ${filtersActive ? 'filter-capsule--filtered' : ''}`}
      >
        <div className="asset-filter-container">
          <button
            ref={assetButtonRef}
            type="button"
            className={`asset-filter-btn ${isAssetFilterActive ? 'active' : ''}`}
            aria-expanded={filters.isAssetDropdownOpen}
            aria-haspopup="listbox"
            aria-label={assetAriaLabel}
            disabled={loading}
            onClick={() =>
              setFilters((prev) => ({ ...prev, isAssetDropdownOpen: !prev.isAssetDropdownOpen }))
            }
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="14" y2="18" />
            </svg>
            <span
              className={`asset-filter-label ${
                isAssetFilterActive ? 'asset-filter-label--ticker' : ''
              }`}
            >
              {filters.selectedAsset === 'all' ? 'Filtrar ativo' : filters.selectedAsset}
            </span>
            {isAssetFilterActive && totalTradeCount > 0 && (
              <span className="asset-filter-count-pill" aria-hidden="true">
                {filteredCount}/{totalTradeCount}
              </span>
            )}
            <svg
              className={`asset-filter-chevron ${filters.isAssetDropdownOpen ? 'open' : ''}`}
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          <div
            ref={assetDropdownRef}
            className={`asset-dropdown ${filters.isAssetDropdownOpen ? 'show' : ''}`}
            role="listbox"
            aria-label="Ativos com trades registrados"
          >
            <div className="asset-dropdown-header">ATIVOS DISPONÍVEIS</div>
            <button
              type="button"
              role="option"
              aria-selected={filters.selectedAsset === 'all'}
              className={`asset-option ${filters.selectedAsset === 'all' ? 'selected' : ''}`}
              disabled={loading}
              onClick={() => handleAssetSelect('all')}
            >
              <span className="asset-option-bullet all">•</span>
              <span className="asset-option-name">Todos os Ativos</span>
              <span className="asset-option-count">{totalTradeCount}</span>
            </button>
            {availableAssets.length === 0 ? (
              totalTradeCount > 0 ? (
                <p className="asset-dropdown-empty">
                  Nenhum ativo cadastrado nos trades. Preencha o campo ativo para usar este filtro.
                </p>
              ) : null
            ) : (
              availableAssets.map((asset) => (
                <button
                  type="button"
                  key={asset.name}
                  role="option"
                  aria-selected={filters.selectedAsset === asset.name}
                  className={`asset-option ${filters.selectedAsset === asset.name ? 'selected' : ''}`}
                  disabled={loading}
                  onClick={() => handleAssetSelect(asset.name)}
                >
                  <span className="asset-option-bullet">•</span>
                  <span className="asset-option-name">{asset.name}</span>
                  <span className="asset-option-count">{asset.count}</span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="divider" aria-hidden="true" />

        <div className="asset-filter-container">
          <button
            ref={setupButtonRef}
            type="button"
            className={`asset-filter-btn ${isSetupFilterActive ? 'active' : ''}`}
            aria-expanded={filters.isSetupDropdownOpen}
            aria-haspopup="listbox"
            aria-label={setupAriaLabel}
            disabled={loading}
            onClick={() =>
              setFilters((prev) => ({ ...prev, isSetupDropdownOpen: !prev.isSetupDropdownOpen }))
            }
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="14" y2="18" />
            </svg>
            <span
              className={`asset-filter-label ${
                isSetupFilterActive ? 'asset-filter-label--ticker' : ''
              }`}
            >
              {filters.selectedSetup === 'all' ? 'Filtrar setup' : filters.selectedSetup}
            </span>
            <svg
              className={`asset-filter-chevron ${filters.isSetupDropdownOpen ? 'open' : ''}`}
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          <div
            ref={setupDropdownRef}
            className={`asset-dropdown ${filters.isSetupDropdownOpen ? 'show' : ''}`}
            role="listbox"
            aria-label="Setups com trades registrados"
          >
            <div className="asset-dropdown-header">SETUPS DISPONÍVEIS</div>
            <button
              type="button"
              role="option"
              aria-selected={filters.selectedSetup === 'all'}
              className={`asset-option ${filters.selectedSetup === 'all' ? 'selected' : ''}`}
              disabled={loading}
              onClick={() => handleSetupSelect('all')}
            >
              <span className="asset-option-bullet all">•</span>
              <span className="asset-option-name">Todos os Setups</span>
              <span className="asset-option-count">{totalTradeCount}</span>
            </button>
            {availableSetups.length === 0 ? (
              totalTradeCount > 0 ? (
                <p className="asset-dropdown-empty">
                  Nenhum setup cadastrado nos trades. Preencha o campo setup para usar este filtro.
                </p>
              ) : null
            ) : (
              availableSetups.map((item) => (
                <button
                  type="button"
                  key={item.name}
                  role="option"
                  aria-selected={filters.selectedSetup === item.name}
                  className={`asset-option ${filters.selectedSetup === item.name ? 'selected' : ''}`}
                  disabled={loading}
                  onClick={() => handleSetupSelect(item.name)}
                >
                  <span className="asset-option-bullet">•</span>
                  <span className="asset-option-name">{item.name}</span>
                  <span className="asset-option-count">{item.count}</span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="divider" aria-hidden="true" />

        <div
          ref={tablistRef}
          className="filter-tabs"
          role="tablist"
          aria-label="Filtrar por resultado da operação"
          onKeyDown={onTabKeyDown}
        >
          {statusTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-tab-id={tab.id}
              id={`filter-tab-${tab.id}`}
              aria-selected={filters.activeTab === tab.id}
              tabIndex={filters.activeTab === tab.id ? 0 : -1}
              className={`tab-btn ${filters.activeTab === tab.id ? 'active' : ''}`}
              data-filter={tab.dataFilter}
              title={tab.title}
              disabled={loading}
              onClick={() => handleTabClick(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="divider divider--compact" aria-hidden="true" />

        <div className="filter-tools-group" role="group" aria-label="Revisão e período">
          <button
            type="button"
            className={`filter-tool-btn filter-tool-btn--favorite ${
              filters.onlyFavorites ? 'active' : ''
            }`}
            aria-pressed={filters.onlyFavorites}
            disabled={loading}
            title={
              filters.onlyFavorites
                ? 'Mostrando apenas favoritos — clique para ver todos'
                : 'Mostrar apenas trades favoritos'
            }
            onClick={() => setFilters((prev) => ({ ...prev, onlyFavorites: !prev.onlyFavorites }))}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill={filters.onlyFavorites ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span className="visually-hidden">Somente favoritos</span>
          </button>

          <button
            ref={dateButtonRef}
            type="button"
            className={`filter-tool-btn filter-tool-btn--date ${isDateFilterActive ? 'active' : ''}`}
            aria-expanded={filters.isDateDropdownOpen}
            aria-haspopup="dialog"
            aria-pressed={isDateFilterActive}
            aria-label={
              isDateFilterActive
                ? 'Período filtrado. Abrir opções de data'
                : 'Filtrar lista por período'
            }
            disabled={loading}
            onClick={() =>
              setFilters((prev) => ({ ...prev, isDateDropdownOpen: !prev.isDateDropdownOpen }))
            }
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span className="visually-hidden">Calendário</span>
          </button>
        </div>

        {(summaryParts || loading) && (
          <>
            <div className="divider divider--capsule-trail" aria-hidden="true" />
            <div
              className={`filter-capsule-count ${
                filtersActive ? 'filter-capsule-count--filtered' : ''
              } ${loading ? 'filter-capsule-count--loading' : ''}`}
              role="status"
              aria-live="polite"
            >
              {loading && totalTradeCount === 0 ? (
                <span className="filter-bar-summary-loading">Carregando diário…</span>
              ) : (
                <>
                  {summaryParts ?? (
                    <span className="filter-bar-summary-loading">Carregando diário…</span>
                  )}
                  {loading && totalTradeCount > 0 && (
                    <span className="filter-bar-summary-updating"> · atualizando</span>
                  )}
                </>
              )}
            </div>
          </>
        )}

        <div
          ref={dateDropdownRef}
          className={`date-dropdown ${filters.isDateDropdownOpen ? 'show' : ''}`}
          role="dialog"
          aria-label="Período"
        >
          <button
            type="button"
            className={`date-option ${filters.dateRange === 'all' ? 'selected' : ''}`}
            disabled={loading}
            onClick={() => handleDatePresetClick('all')}
          >
            Todo o Período
          </button>
          <button
            type="button"
            className={`date-option ${filters.dateRange === 'today' ? 'selected' : ''}`}
            disabled={loading}
            onClick={() => handleDatePresetClick('today')}
          >
            Hoje
          </button>
          <button
            type="button"
            className={`date-option ${filters.dateRange === 'week' ? 'selected' : ''}`}
            disabled={loading}
            onClick={() => handleDatePresetClick('week')}
          >
            Esta Semana
          </button>
          <button
            type="button"
            className={`date-option ${filters.dateRange === 'month' ? 'selected' : ''}`}
            disabled={loading}
            onClick={() => handleDatePresetClick('month')}
          >
            Este Mês
          </button>

          <div className="date-custom-inputs">
            <div className="date-field">
              <label htmlFor="filter-date-start">De:</label>
              <input
                id="filter-date-start"
                type="date"
                value={filters.dateStart}
                disabled={loading}
                onChange={(e) => {
                  const v = e.target.value
                  setFilters((prev) => {
                    const next = { ...prev, dateStart: v }
                    if (v || prev.dateEnd) next.dateRange = 'custom'
                    return next
                  })
                }}
              />
            </div>
            <div className="date-field">
              <label htmlFor="filter-date-end">Até:</label>
              <input
                id="filter-date-end"
                type="date"
                value={filters.dateEnd}
                disabled={loading}
                onChange={(e) => {
                  const v = e.target.value
                  setFilters((prev) => {
                    const next = { ...prev, dateEnd: v }
                    if (prev.dateStart || v) next.dateRange = 'custom'
                    return next
                  })
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

FilterBar.propTypes = {
  onFilterChange: PropTypes.func.isRequired,
  availableAssets: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      count: PropTypes.number.isRequired
    })
  ),
  availableSetups: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      count: PropTypes.number.isRequired
    })
  ),
  filteredCount: PropTypes.number,
  totalTradeCount: PropTypes.number,
  filtersActive: PropTypes.bool,
  loading: PropTypes.bool,
  filterPresetVersion: PropTypes.number,
  filterPreset: PropTypes.shape({
    selectedAsset: PropTypes.string,
    selectedSetup: PropTypes.string,
    setup: PropTypes.string,
    status: PropTypes.string,
    date: PropTypes.shape({
      range: PropTypes.string,
      start: PropTypes.string,
      end: PropTypes.string
    }),
    onlyFavorites: PropTypes.bool
  })
}

export default FilterBar
