import { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react'
import PropTypes from 'prop-types'
import { CalendarRange, Funnel } from 'lucide-react'
import './FilterBar.css'

/**
 * Barra de filtros para a página de Performance/Stats
 * Contém filtro por ativo (dropdown) e filtro de data.
 *
 * H1.1/H1.3: expõe `openDatePicker()`, `openAssetPicker()`, `clearAsset()` e
 * `expandPeriodToAll()` via ref.
 *
 * @param {boolean} [assetOnly=false] — Quando true, oculta o acionador visual do
 * filtro de data na cápsula (o calendário continua abrindo via `openDatePicker()`).
 * @param {'default'|'cockpit'} [variant='default'] — `cockpit` renderiza triggers
 * no estilo do header do Cockpit (período + Filtrar).
 * @param {string} [periodLabel='Todo o histórico'] — Rótulo do botão de período (variant cockpit).
 * @param {(open: boolean) => void} [onDateDropdownOpenChange] — Sincroniza `aria-expanded`
 * no botão de período do header (StatsPage).
 *
 * @component
 */
const STATS_DATE_RANGE_PANEL_ID = 'stats-date-range-panel'
const STATS_ASSET_DROPDOWN_ID = 'stats-asset-dropdown-panel'

const StatsFilterBar = forwardRef(function StatsFilterBar(
  {
    onFilterChange,
    availableAssets = [],
    assetOnly = false,
    variant = 'default',
    periodLabel = 'Todo o histórico',
    onDateDropdownOpenChange
  },
  ref
) {
  const [filters, setFilters] = useState({
    selectedAsset: 'all',
    dateRange: 'all',
    dateStart: '',
    dateEnd: '',
    isDateDropdownOpen: false,
    isAssetDropdownOpen: false
  })

  const dateDropdownRef = useRef(null)
  const dateButtonRef = useRef(null)
  const assetDropdownRef = useRef(null)
  const assetButtonRef = useRef(null)

  // Imperative API para o chip persistente do header.
  useImperativeHandle(
    ref,
    () => ({
      openDatePicker: () => {
        setFilters((prev) => ({
          ...prev,
          isDateDropdownOpen: true,
          isAssetDropdownOpen: false
        }))
      },
      openAssetPicker: () => {
        setFilters((prev) => ({
          ...prev,
          isAssetDropdownOpen: true,
          isDateDropdownOpen: false
        }))
      },
      clearAsset: () => {
        setFilters((prev) => ({
          ...prev,
          selectedAsset: 'all',
          isAssetDropdownOpen: false
        }))
      },
      /** Volta o período para “todo o histórico” (Fase B — recorte vazio). */
      expandPeriodToAll: () => {
        setFilters((prev) => ({
          ...prev,
          dateRange: 'all',
          dateStart: '',
          dateEnd: '',
          isDateDropdownOpen: false,
          isAssetDropdownOpen: false
        }))
      }
    }),
    []
  )

  // Fechar dropdowns ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Fechar dropdown de data
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(event.target)) {
        const btn = dateButtonRef.current
        if (!btn || !btn.contains(event.target)) {
          setFilters((prev) => ({ ...prev, isDateDropdownOpen: false }))
        }
      }
      // Fechar dropdown de ativo
      if (
        assetDropdownRef.current &&
        !assetDropdownRef.current.contains(event.target) &&
        assetButtonRef.current &&
        !assetButtonRef.current.contains(event.target)
      ) {
        setFilters((prev) => ({ ...prev, isAssetDropdownOpen: false }))
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Notificar quando filtros mudarem
  useEffect(() => {
    onFilterChange({
      search: filters.selectedAsset === 'all' ? '' : filters.selectedAsset,
      date: {
        range: filters.dateRange,
        start: filters.dateStart,
        end: filters.dateEnd
      }
    })
  }, [filters.selectedAsset, filters.dateRange, filters.dateStart, filters.dateEnd, onFilterChange])

  useEffect(() => {
    onDateDropdownOpenChange?.(filters.isDateDropdownOpen)
  }, [filters.isDateDropdownOpen, onDateDropdownOpenChange])

  const handleAssetSelect = (asset) => {
    setFilters((prev) => ({
      ...prev,
      selectedAsset: asset,
      isAssetDropdownOpen: false
    }))
  }

  const handleDatePresetClick = (preset) => {
    setFilters((prev) => ({
      ...prev,
      dateRange: preset,
      dateStart: '',
      dateEnd: '',
      isDateDropdownOpen: false
    }))
  }

  const handleCustomDateChange = () => {
    if (filters.dateStart || filters.dateEnd) {
      setFilters((prev) => ({ ...prev, dateRange: 'custom' }))
    }
  }

  const isDateFilterActive = filters.dateRange !== 'all'
  const isAssetFilterActive = filters.selectedAsset !== 'all'

  const totalTrades = availableAssets.reduce((sum, a) => sum + a.count, 0)

  const toggleAssetDropdown = () =>
    setFilters((prev) => ({
      ...prev,
      isAssetDropdownOpen: !prev.isAssetDropdownOpen,
      isDateDropdownOpen: false
    }))

  const toggleDateDropdown = () =>
    setFilters((prev) => ({
      ...prev,
      isDateDropdownOpen: !prev.isDateDropdownOpen,
      isAssetDropdownOpen: false
    }))

  const assetDropdown = (
    <div
      ref={assetDropdownRef}
      id={STATS_ASSET_DROPDOWN_ID}
      role="group"
      aria-label="Ativos disponíveis"
      className={`asset-dropdown ${filters.isAssetDropdownOpen ? 'show' : ''}`}
    >
      <div className="asset-dropdown-header">ATIVOS DISPONÍVEIS</div>
      <button
        type="button"
        className={`asset-option ${filters.selectedAsset === 'all' ? 'selected' : ''}`}
        onClick={() => handleAssetSelect('all')}
      >
        <span className="asset-option-bullet all">•</span>
        <span className="asset-option-name">Todos os Ativos</span>
        <span className="asset-option-count">{totalTrades}</span>
      </button>
      {availableAssets.map((asset) => (
        <button
          key={asset.name}
          type="button"
          className={`asset-option ${filters.selectedAsset === asset.name ? 'selected' : ''}`}
          onClick={() => handleAssetSelect(asset.name)}
        >
          <span className="asset-option-bullet">•</span>
          <span className="asset-option-name">{asset.name}</span>
          <span className="asset-option-count">{asset.count}</span>
        </button>
      ))}
    </div>
  )

  const dateDropdown = (
    <div
      ref={dateDropdownRef}
      id={STATS_DATE_RANGE_PANEL_ID}
      role="region"
      aria-label="Período de análise"
      className={`date-dropdown ${filters.isDateDropdownOpen ? 'show' : ''}`}
    >
      <button
        type="button"
        className={`date-option ${filters.dateRange === 'all' ? 'selected' : ''}`}
        onClick={() => handleDatePresetClick('all')}
      >
        Todo o Período
      </button>
      <button
        type="button"
        className={`date-option ${filters.dateRange === 'today' ? 'selected' : ''}`}
        onClick={() => handleDatePresetClick('today')}
      >
        Hoje
      </button>
      <button
        type="button"
        className={`date-option ${filters.dateRange === 'week' ? 'selected' : ''}`}
        onClick={() => handleDatePresetClick('week')}
      >
        Esta Semana
      </button>
      <button
        type="button"
        className={`date-option ${filters.dateRange === 'month' ? 'selected' : ''}`}
        onClick={() => handleDatePresetClick('month')}
      >
        Este Mês
      </button>

      <div className="date-custom-inputs">
        <div className="date-field">
          <label>De:</label>
          <input
            type="date"
            value={filters.dateStart}
            onChange={(e) => {
              setFilters((prev) => ({ ...prev, dateStart: e.target.value }))
              handleCustomDateChange()
            }}
          />
        </div>
        <div className="date-field">
          <label>Até:</label>
          <input
            type="date"
            value={filters.dateEnd}
            onChange={(e) => {
              setFilters((prev) => ({ ...prev, dateEnd: e.target.value }))
              handleCustomDateChange()
            }}
          />
        </div>
      </div>
    </div>
  )

  if (variant === 'cockpit') {
    return (
      <div className="cockpit-filter-toolbar" role="group" aria-label="Filtros da performance">
        <div className="cockpit-filter-toolbar__item cockpit-filter-toolbar__item--period">
          <button
            ref={dateButtonRef}
            type="button"
            className={`cockpit-filter-btn ${isDateFilterActive ? 'is-active' : ''}`}
            aria-haspopup="true"
            aria-expanded={filters.isDateDropdownOpen}
            aria-controls={STATS_DATE_RANGE_PANEL_ID}
            aria-label={`${periodLabel}. Alterar período de análise.`}
            title={periodLabel}
            onClick={toggleDateDropdown}
          >
            <CalendarRange size={15} aria-hidden />
            <span className="cockpit-filter-btn__label">{periodLabel}</span>
          </button>
          {dateDropdown}
        </div>

        <div className="cockpit-filter-toolbar__item cockpit-filter-toolbar__item--asset">
          <button
            ref={assetButtonRef}
            type="button"
            id="stats-asset-filter-trigger"
            className={`cockpit-filter-btn ${isAssetFilterActive ? 'is-active' : ''}`}
            aria-haspopup="dialog"
            aria-expanded={filters.isAssetDropdownOpen}
            aria-controls={STATS_ASSET_DROPDOWN_ID}
            aria-label={
              isAssetFilterActive
                ? `Ativo selecionado: ${filters.selectedAsset}. Abrir lista para trocar.`
                : 'Filtrar por ativo'
            }
            onClick={toggleAssetDropdown}
          >
            <Funnel size={15} aria-hidden />
            <span className="cockpit-filter-btn__label">
              {isAssetFilterActive ? filters.selectedAsset : 'Filtrar'}
            </span>
          </button>
          {assetDropdown}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`filter-capsule stats-filter-capsule ${assetOnly ? 'stats-filter-capsule--asset-only' : ''}`}
    >
      <div className="asset-filter-container">
        <button
          ref={assetButtonRef}
          type="button"
          id="stats-asset-filter-trigger"
          className={`asset-filter-btn ${isAssetFilterActive ? 'active' : ''}`}
          aria-haspopup="dialog"
          aria-expanded={filters.isAssetDropdownOpen}
          aria-controls={STATS_ASSET_DROPDOWN_ID}
          aria-label={
            isAssetFilterActive
              ? `Ativo selecionado: ${filters.selectedAsset}. Abrir lista para trocar.`
              : 'Filtrar por ativo ou ver todos'
          }
          onClick={toggleAssetDropdown}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <span className="asset-filter-label">
            {filters.selectedAsset === 'all' ? 'Filtrar por ativo…' : filters.selectedAsset}
          </span>
          <svg
            className={`asset-filter-chevron ${filters.isAssetDropdownOpen ? 'open' : ''}`}
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        {assetDropdown}
      </div>

      {!assetOnly && (
        <>
          <div className="divider" />
          <button
            ref={dateButtonRef}
            type="button"
            className={`date-filter-btn ${isDateFilterActive ? 'active' : ''}`}
            aria-haspopup="true"
            aria-expanded={filters.isDateDropdownOpen}
            aria-controls={STATS_DATE_RANGE_PANEL_ID}
            aria-label="Filtrar estatísticas por data"
            onClick={toggleDateDropdown}
            title="Filtrar por data"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </button>
        </>
      )}

      {dateDropdown}
    </div>
  )
})

StatsFilterBar.propTypes = {
  onFilterChange: PropTypes.func.isRequired,
  onDateDropdownOpenChange: PropTypes.func,
  assetOnly: PropTypes.bool,
  variant: PropTypes.oneOf(['default', 'cockpit']),
  periodLabel: PropTypes.string,
  availableAssets: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      count: PropTypes.number.isRequired
    })
  )
}

export default StatsFilterBar
