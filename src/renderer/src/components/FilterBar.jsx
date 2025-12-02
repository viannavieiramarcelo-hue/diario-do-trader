import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import './FilterBar.css'

const FilterBar = ({ onFilterChange }) => {
  const [filters, setFilters] = useState({
    searchText: '',
    activeTab: 'all',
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

  // Notificar App quando filtros mudarem
  useEffect(() => {
    onFilterChange({
      search: filters.searchText,
      status: filters.activeTab,
      date: {
        range: filters.dateRange,
        start: filters.dateStart,
        end: filters.dateEnd
      }
    })
  }, [
    filters.searchText,
    filters.activeTab,
    filters.dateRange,
    filters.dateStart,
    filters.dateEnd,
    onFilterChange
  ])

  const handleTabClick = (tab) => {
    setFilters((prev) => ({ ...prev, activeTab: tab }))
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

  return (
    <div className="filter-capsule">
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
          placeholder="Buscar trade..."
          value={filters.searchText}
          onChange={(e) => setFilters((prev) => ({ ...prev, searchText: e.target.value }))}
        />
      </div>

      <div className="divider" />

      {/* Tabs de Status */}
      <div className="filter-tabs">
        <button
          className={`tab-btn ${filters.activeTab === 'all' ? 'active' : ''}`}
          onClick={() => handleTabClick('all')}
        >
          Todos
        </button>
        <button
          className={`tab-btn ${filters.activeTab === 'gain' ? 'active' : ''}`}
          data-filter="gain"
          onClick={() => handleTabClick('gain')}
        >
          Gain
        </button>
        <button
          className={`tab-btn ${filters.activeTab === 'loss' ? 'active' : ''}`}
          data-filter="loss"
          onClick={() => handleTabClick('loss')}
        >
          Loss
        </button>
        <button
          className={`tab-btn ${filters.activeTab === 'open' ? 'active' : ''}`}
          onClick={() => handleTabClick('open')}
        >
          Abertos
        </button>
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

FilterBar.propTypes = {
  onFilterChange: PropTypes.func.isRequired
}

export default FilterBar
