import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import './FilterBar.css'

/**
 * Barra de filtros para a página de Performance/Stats
 * Contém filtro por ativo (dropdown) e filtro de data
 * 
 * @component
 */
const StatsFilterBar = ({ onFilterChange, availableAssets = [] }) => {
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

    // Fechar dropdowns ao clicar fora
    useEffect(() => {
        const handleClickOutside = (event) => {
            // Fechar dropdown de data
            if (
                dateDropdownRef.current &&
                !dateDropdownRef.current.contains(event.target) &&
                dateButtonRef.current &&
                !dateButtonRef.current.contains(event.target)
            ) {
                setFilters((prev) => ({ ...prev, isDateDropdownOpen: false }))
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
    }, [
        filters.selectedAsset,
        filters.dateRange,
        filters.dateStart,
        filters.dateEnd,
        onFilterChange
    ])

    const handleAssetSelect = (asset) => {
        setFilters((prev) => ({
            ...prev,
            selectedAsset: asset,
            isAssetDropdownOpen: false
        }))
    }

    const handleDatePresetClick = (preset) => {
        setFilters((prev) => ({ ...prev, dateRange: preset, dateStart: '', dateEnd: '' }))
    }

    const handleCustomDateChange = () => {
        if (filters.dateStart || filters.dateEnd) {
            setFilters((prev) => ({ ...prev, dateRange: 'custom' }))
        }
    }

    const isDateFilterActive = filters.dateRange !== 'all'
    const isAssetFilterActive = filters.selectedAsset !== 'all'

    // Contar trades por ativo
    const getAssetCount = (asset) => {
        const found = availableAssets.find(a => a.name === asset)
        return found ? found.count : 0
    }

    const totalTrades = availableAssets.reduce((sum, a) => sum + a.count, 0)

    return (
        <div className="filter-capsule stats-filter-capsule">
            {/* Dropdown de Ativo */}
            <div className="asset-filter-container">
                <button
                    ref={assetButtonRef}
                    className={`asset-filter-btn ${isAssetFilterActive ? 'active' : ''}`}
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
                    >
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.35-4.35" />
                    </svg>
                    <span className="asset-filter-label">
                        {filters.selectedAsset === 'all' ? 'Filtrar Ativo' : filters.selectedAsset}
                    </span>
                    <svg
                        className={`asset-filter-chevron ${filters.isAssetDropdownOpen ? 'open' : ''}`}
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                    >
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </button>

                {/* Dropdown de Ativos */}
                <div
                    ref={assetDropdownRef}
                    className={`asset-dropdown ${filters.isAssetDropdownOpen ? 'show' : ''}`}
                >
                    <div className="asset-dropdown-header">ATIVOS DISPONÍVEIS</div>
                    <button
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
                            className={`asset-option ${filters.selectedAsset === asset.name ? 'selected' : ''}`}
                            onClick={() => handleAssetSelect(asset.name)}
                        >
                            <span className="asset-option-bullet">•</span>
                            <span className="asset-option-name">{asset.name}</span>
                            <span className="asset-option-count">{asset.count}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="divider" />

            {/* Botão de Filtro de Data */}
            <button
                ref={dateButtonRef}
                className={`date-filter-btn ${isDateFilterActive ? 'active' : ''}`}
                onClick={() =>
                    setFilters((prev) => ({ ...prev, isDateDropdownOpen: !prev.isDateDropdownOpen }))
                }
                title="Filtrar por data"
            >
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                >
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
            </button>

            {/* Dropdown de Data */}
            <div
                ref={dateDropdownRef}
                className={`date-dropdown ${filters.isDateDropdownOpen ? 'show' : ''}`}
            >
                <button
                    className={`date-option ${filters.dateRange === 'all' ? 'selected' : ''}`}
                    onClick={() => handleDatePresetClick('all')}
                >
                    Todo o Período
                </button>
                <button
                    className={`date-option ${filters.dateRange === 'today' ? 'selected' : ''}`}
                    onClick={() => handleDatePresetClick('today')}
                >
                    Hoje
                </button>
                <button
                    className={`date-option ${filters.dateRange === 'week' ? 'selected' : ''}`}
                    onClick={() => handleDatePresetClick('week')}
                >
                    Esta Semana
                </button>
                <button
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
        </div>
    )
}

StatsFilterBar.propTypes = {
    onFilterChange: PropTypes.func.isRequired,
    availableAssets: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.string.isRequired,
            count: PropTypes.number.isRequired
        })
    )
}

export default StatsFilterBar
