/* eslint-env jest */
/**
 * Unit tests for holidays.js module
 *
 * Tests Easter calculation, holiday generation, and business day utilities
 *
 * @jest-environment node
 */

import {
  calculateEaster,
  getMovableHolidays,
  getHolidaysForYear,
  isBusinessDay,
  getLastBusinessDayOfMonth,
  formatDateToISO
} from '../holidays'

// ==========================================================================
// calculateEaster - Easter Sunday calculation
// ==========================================================================

describe('calculateEaster()', () => {
  it('should calculate Easter 2024 correctly (March 31)', () => {
    const easter = calculateEaster(2024)
    expect(easter.getFullYear()).toBe(2024)
    expect(easter.getMonth()).toBe(2) // March (0-indexed)
    expect(easter.getDate()).toBe(31)
  })

  it('should calculate Easter 2025 correctly (April 20)', () => {
    const easter = calculateEaster(2025)
    expect(easter.getFullYear()).toBe(2025)
    expect(easter.getMonth()).toBe(3) // April
    expect(easter.getDate()).toBe(20)
  })

  it('should calculate Easter 2026 correctly (April 5)', () => {
    const easter = calculateEaster(2026)
    expect(easter.getFullYear()).toBe(2026)
    expect(easter.getMonth()).toBe(3) // April
    expect(easter.getDate()).toBe(5)
  })
})

// ==========================================================================
// getMovableHolidays - Movable holiday dates
// ==========================================================================

describe('getMovableHolidays()', () => {
  it('should return 4 movable holidays', () => {
    const holidays = getMovableHolidays(2024)
    expect(holidays).toHaveLength(4)
  })

  it('should calculate Carnaval 2024 correctly (Feb 12-13)', () => {
    const holidays = getMovableHolidays(2024)
    const carnavalMonday = holidays.find((h) => h.name === 'Carnaval (Segunda)')
    const carnavalTuesday = holidays.find((h) => h.name === 'Carnaval (Terça)')

    expect(carnavalMonday.date.getMonth()).toBe(1) // February
    expect(carnavalMonday.date.getDate()).toBe(12)
    expect(carnavalTuesday.date.getDate()).toBe(13)
  })

  it('should calculate Good Friday 2024 correctly (March 29)', () => {
    const holidays = getMovableHolidays(2024)
    const goodFriday = holidays.find((h) => h.name === 'Sexta-feira Santa')

    expect(goodFriday.date.getMonth()).toBe(2) // March
    expect(goodFriday.date.getDate()).toBe(29)
  })

  it('should calculate Corpus Christi 2024 correctly (May 30)', () => {
    const holidays = getMovableHolidays(2024)
    const corpusChristi = holidays.find((h) => h.name === 'Corpus Christi')

    expect(corpusChristi.date.getMonth()).toBe(4) // May
    expect(corpusChristi.date.getDate()).toBe(30)
  })

  it('should calculate Carnaval 2025 correctly (Mar 3-4)', () => {
    const holidays = getMovableHolidays(2025)
    const carnavalMonday = holidays.find((h) => h.name === 'Carnaval (Segunda)')
    const carnavalTuesday = holidays.find((h) => h.name === 'Carnaval (Terça)')

    expect(carnavalMonday.date.getMonth()).toBe(2) // March
    expect(carnavalMonday.date.getDate()).toBe(3)
    expect(carnavalTuesday.date.getDate()).toBe(4)
  })
})

// ==========================================================================
// getHolidaysForYear - Complete holiday set
// ==========================================================================

describe('getHolidaysForYear()', () => {
  it('should return a Set with expected holidays', () => {
    const holidays = getHolidaysForYear(2024)
    expect(holidays instanceof Set).toBe(true)
    expect(holidays.size).toBeGreaterThan(10)
  })

  it('should contain fixed holidays in correct format', () => {
    const holidays = getHolidaysForYear(2024)

    // Check fixed holidays
    expect(holidays.has('2024-01-01')).toBe(true) // Confraternização
    expect(holidays.has('2024-04-21')).toBe(true) // Tiradentes
    expect(holidays.has('2024-05-01')).toBe(true) // Trabalho
    expect(holidays.has('2024-09-07')).toBe(true) // Independência
    expect(holidays.has('2024-10-12')).toBe(true) // Aparecida
    expect(holidays.has('2024-11-02')).toBe(true) // Finados
    expect(holidays.has('2024-11-15')).toBe(true) // Proclamação
    expect(holidays.has('2024-11-20')).toBe(true) // Consciência Negra
    expect(holidays.has('2024-12-25')).toBe(true) // Natal
    expect(holidays.has('2024-12-31')).toBe(true) // Último dia útil
  })

  it('should contain movable holidays', () => {
    const holidays = getHolidaysForYear(2024)

    // Carnaval 2024
    expect(holidays.has('2024-02-12')).toBe(true)
    expect(holidays.has('2024-02-13')).toBe(true)

    // Sexta-feira Santa 2024
    expect(holidays.has('2024-03-29')).toBe(true)

    // Corpus Christi 2024
    expect(holidays.has('2024-05-30')).toBe(true)
  })
})

// ==========================================================================
// isBusinessDay - Business day validation
// ==========================================================================

describe('isBusinessDay()', () => {
  it('should return false for Saturday', () => {
    const saturday = new Date(2024, 0, 6) // Jan 6, 2024 is Saturday
    expect(isBusinessDay(saturday)).toBe(false)
  })

  it('should return false for Sunday', () => {
    const sunday = new Date(2024, 0, 7) // Jan 7, 2024 is Sunday
    expect(isBusinessDay(sunday)).toBe(false)
  })

  it('should return true for Monday without holiday check', () => {
    const monday = new Date(2024, 0, 8) // Jan 8, 2024 is Monday
    expect(isBusinessDay(monday)).toBe(true)
  })

  it('should return false for holiday when holidays provided', () => {
    const holidays = new Set(['2024-01-01'])
    const newYear = new Date(2024, 0, 1) // Jan 1, 2024
    expect(isBusinessDay(newYear, holidays)).toBe(false)
  })

  it('should return true for regular weekday with holidays check', () => {
    const holidays = new Set(['2024-01-01'])
    const jan2 = new Date(2024, 0, 2) // Jan 2, 2024 (Tuesday)
    expect(isBusinessDay(jan2, holidays)).toBe(true)
  })
})

// ==========================================================================
// getLastBusinessDayOfMonth - Last business day calculation
// ==========================================================================

describe('getLastBusinessDayOfMonth()', () => {
  it('should handle month ending on weekday', () => {
    // January 2024 ends on Wednesday 31st  
    const result = getLastBusinessDayOfMonth(2024, 1)
    expect(result.getDate()).toBe(31)
  })

  it('should handle month ending on weekend', () => {
    // March 2024 ends on Sunday 31st
    const result = getLastBusinessDayOfMonth(2024, 3)
    expect(result.getDate()).toBe(29) // Friday
  })

  it('should skip holidays when provided', () => {
    // Create holidays including Jan 31
    const holidays = new Set(['2024-01-31'])
    const result = getLastBusinessDayOfMonth(2024, 1, holidays)
    expect(result.getDate()).toBe(30) // Skip 31st holiday
  })

  it('should handle December 31 being a holiday', () => {
    const holidays = getHolidaysForYear(2024)
    const result = getLastBusinessDayOfMonth(2024, 12, holidays)
    // Dec 31, 2024 is Tuesday but is a bank holiday
    // So last business day should be Dec 30 (Monday)
    expect(result.getDate()).toBe(30)
  })
})

// ==========================================================================
// formatDateToISO - Date formatting
// ==========================================================================

describe('formatDateToISO()', () => {
  it('should format date correctly', () => {
    const date = new Date(2024, 0, 15) // Jan 15, 2024
    expect(formatDateToISO(date)).toBe('2024-01-15')
  })

  it('should pad single digit months and days', () => {
    const date = new Date(2024, 0, 5) // Jan 5, 2024
    expect(formatDateToISO(date)).toBe('2024-01-05')
  })
})

// ==========================================================================
// Integration: DARF due date with holidays
// ==========================================================================

describe('DARF Due Date Integration', () => {
  it('should calculate correct due date for November 2024 DARF', () => {
    const holidays = getHolidaysForYear(2024)
    // Trade in November 2024 -> Due December 2024
    // Dec 31, 2024 is bank holiday, Dec 30 is Monday
    const lastBusinessDay = getLastBusinessDayOfMonth(2024, 12, holidays)
    expect(lastBusinessDay.getDate()).toBe(30)
    expect(lastBusinessDay.getMonth()).toBe(11) // December
  })

  it('should calculate correct due date for February 2025 DARF', () => {
    const holidays = getHolidaysForYear(2025)
    // Trade in February 2025 -> Due March 2025
    // March 31, 2025 is Monday (not a holiday in 2025)
    const lastBusinessDay = getLastBusinessDayOfMonth(2025, 3, holidays)
    expect(lastBusinessDay.getDate()).toBe(31)
  })
})
