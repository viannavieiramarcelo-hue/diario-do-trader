import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import './FilterBar.css'

/**
 * Barra de filtros para a página de Performance/Stats
 * Contém apenas busca por ativo e filtro de data
 * 
 * @component
 */
const StatsFilterBar = ({ onFilterChange }) => {
    const [filters, setFilters] = useState({
        searchText: '',
        dateRange: 'all',
        dateStart: '',
        dateEnd: '',
        isDateDropdownOpen: false
    })

    const dropdownRef = useRef(null)
    const buttonRef = useRef(null)

    // Fechar dropdown ao clicar fora
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target) &&
                buttonRef.current &&
                !buttonRef.current.contains(event.target)
            ) {
                setFilters((prev) => ({ ...prev, isDateDropdownOpen: false }))
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // Notificar quando filtros mudarem
    useEffect(() => {
        onFilterChange({
            search: filters.searchText,
            date: {
                range: filters.dateRange,
                start: filters.dateStart,
                end: filters.dateEnd
            }
        })
    }, [
        filters.searchText,
        filters.dateRange,
        filters.dateStart,
        filters.dateEnd,
        onFilterChange
    ])

    const handleDatePresetClick = (preset) => {
        setFilters((prev) => ({ ...prev, dateRange: preset, dateStart: '', dateEnd: '' }))
    }

    const handleCustomDateChange = () => {
        if (filters.dateStart || filters.dateEnd) {
            setFilters((prev) => ({ ...prev, dateRange: 'custom' }))
        }
    }

    const isDateFilterActive = filters.dateRange !== 'all'

    return (
        <div className="filter-capsule stats-filter-capsule">
            {/* Área de Busca */}
            <div className="search-area">
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    style={{ color: 'var(--cor-texto-suave)' }}
                >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                </svg>
                <input
                    type="text"
                    className="search-input"
                    placeholder="Buscar ativo..."
                    value={filters.searchText}
                    onChange={(e) => setFilters((prev) => ({ ...prev, searchText: e.target.value }))}
                />
            </div>

            <div className="divider" />

            {/* Botão de Filtro de Data */}
            <button
                ref={buttonRef}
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
                ref={dropdownRef}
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
    onFilterChange: PropTypes.func.isRequired
}

export default StatsFilterBar
