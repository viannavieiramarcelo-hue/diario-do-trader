import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import './DateFilter.css'

function DateFilter({ onFilterChange }) {
    const [dateRange, setDateRange] = useState('all')
    const [customStart, setCustomStart] = useState('')
    const [customEnd, setCustomEnd] = useState('')
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)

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
                setIsDropdownOpen(false)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handlePresetClick = (preset) => {
        setDateRange(preset)
        setCustomStart('')
        setCustomEnd('')
        if (preset !== 'custom') {
            onFilterChange({ range: preset, start: null, end: null })
        }
    }

    const handleCustomDateChange = () => {
        if (customStart || customEnd) {
            setDateRange('custom')
            onFilterChange({
                range: 'custom',
                start: customStart,
                end: customEnd
            })
        }
    }

    const isDateFilterActive = dateRange !== 'all'

    return (
        <div className="date-filter-container">
            <button
                ref={buttonRef}
                className={`date-filter-toggle ${isDateFilterActive ? 'active' : ''}`}
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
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
                <span>Filtrar Data</span>
            </button>

            <div
                ref={dropdownRef}
                className={`date-filter-dropdown ${isDropdownOpen ? 'show' : ''}`}
            >
                <button
                    className={`date-option ${dateRange === 'all' ? 'selected' : ''}`}
                    onClick={() => handlePresetClick('all')}
                >
                    Todo o Período
                </button>
                <button
                    className={`date-option ${dateRange === 'today' ? 'selected' : ''}`}
                    onClick={() => handlePresetClick('today')}
                >
                    Hoje
                </button>
                <button
                    className={`date-option ${dateRange === 'week' ? 'selected' : ''}`}
                    onClick={() => handlePresetClick('week')}
                >
                    Esta Semana
                </button>
                <button
                    className={`date-option ${dateRange === 'month' ? 'selected' : ''}`}
                    onClick={() => handlePresetClick('month')}
                >
                    Este Mês
                </button>

                <div className="date-custom-inputs">
                    <div className="date-field">
                        <label>De:</label>
                        <input
                            type="date"
                            value={customStart}
                            onChange={(e) => {
                                setCustomStart(e.target.value)
                                setTimeout(handleCustomDateChange, 100)
                            }}
                        />
                    </div>
                    <div className="date-field">
                        <label>Até:</label>
                        <input
                            type="date"
                            value={customEnd}
                            onChange={(e) => {
                                setCustomEnd(e.target.value)
                                setTimeout(handleCustomDateChange, 100)
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}

DateFilter.propTypes = {
    onFilterChange: PropTypes.func.isRequired
}

export default DateFilter
