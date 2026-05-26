/**
 * Brazilian National Holidays Module
 *
 * Provides functions to calculate bank holidays for DARF due date calculation.
 * Based on FEBRABAN (Brazilian Federation of Banks) holiday calendar.
 *
 * Fixed holidays: Same date every year
 * Movable holidays: Calculated based on Easter
 *
 * @module utils/holidays
 */

// ============================================================================
// FIXED HOLIDAYS (same date every year)
// ============================================================================

/**
 * Fixed national holidays (month, day)
 * These dates don't change year to year
 */
const FIXED_HOLIDAYS = [
  { month: 1, day: 1, name: 'Confraternização Universal' },
  { month: 4, day: 21, name: 'Tiradentes' },
  { month: 5, day: 1, name: 'Dia do Trabalhador' },
  { month: 9, day: 7, name: 'Independência do Brasil' },
  { month: 10, day: 12, name: 'Nossa Senhora Aparecida' },
  { month: 11, day: 2, name: 'Finados' },
  { month: 11, day: 15, name: 'Proclamação da República' },
  { month: 11, day: 20, name: 'Consciência Negra' },
  { month: 12, day: 25, name: 'Natal' },
  { month: 12, day: 31, name: 'Último dia útil do ano (bancário)' }
]

// ============================================================================
// EASTER CALCULATION (Meeus/Jones/Butcher algorithm)
// ============================================================================

/**
 * Calculates Easter Sunday date for a given year
 * Uses the Meeus/Jones/Butcher algorithm
 *
 * @param {number} year - Year to calculate Easter for
 * @returns {Date} Easter Sunday date
 */
export function calculateEaster(year) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1

  return new Date(year, month - 1, day)
}

// ============================================================================
// MOVABLE HOLIDAYS (based on Easter)
// ============================================================================

/**
 * Calculates movable holidays for a given year
 * All based on Easter Sunday
 *
 * @param {number} year - Year to calculate holidays for
 * @returns {Array<{date: Date, name: string}>} Array of movable holiday dates
 */
export function getMovableHolidays(year) {
  const easter = calculateEaster(year)
  const easterTime = easter.getTime()

  const holidays = []

  // Carnaval: 47 days before Easter (includes Monday and Tuesday)
  // Monday = 48 days before, Tuesday = 47 days before
  const carnavalMonday = new Date(easterTime - 48 * 24 * 60 * 60 * 1000)
  const carnavalTuesday = new Date(easterTime - 47 * 24 * 60 * 60 * 1000)
  holidays.push({ date: carnavalMonday, name: 'Carnaval (Segunda)' })
  holidays.push({ date: carnavalTuesday, name: 'Carnaval (Terça)' })

  // Good Friday: 2 days before Easter
  const goodFriday = new Date(easterTime - 2 * 24 * 60 * 60 * 1000)
  holidays.push({ date: goodFriday, name: 'Sexta-feira Santa' })

  // Corpus Christi: 60 days after Easter
  const corpusChristi = new Date(easterTime + 60 * 24 * 60 * 60 * 1000)
  holidays.push({ date: corpusChristi, name: 'Corpus Christi' })

  return holidays
}

// ============================================================================
// HOLIDAY SET GENERATION
// ============================================================================

/**
 * Gets all holidays for a given year as a Set of date strings (YYYY-MM-DD)
 *
 * @param {number} year - Year to get holidays for
 * @returns {Set<string>} Set of holiday dates in "YYYY-MM-DD" format
 */
export function getHolidaysForYear(year) {
  const holidays = new Set()

  // Add fixed holidays
  FIXED_HOLIDAYS.forEach(({ month, day }) => {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    holidays.add(dateStr)
  })

  // Add movable holidays
  const movable = getMovableHolidays(year)
  movable.forEach(({ date }) => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    holidays.add(`${y}-${m}-${d}`)
  })

  return holidays
}

/**
 * Gets holidays for multiple years (useful for caching)
 *
 * @param {number} startYear - First year
 * @param {number} endYear - Last year
 * @returns {Set<string>} Combined set of holidays
 */
export function getHolidaysForYearRange(startYear, endYear) {
  const holidays = new Set()

  for (let year = startYear; year <= endYear; year++) {
    const yearHolidays = getHolidaysForYear(year)
    yearHolidays.forEach((date) => holidays.add(date))
  }

  return holidays
}

// ============================================================================
// BUSINESS DAY UTILITIES
// ============================================================================

/**
 * Converts a Date to "YYYY-MM-DD" string format
 *
 * @param {Date} date - Date to convert
 * @returns {string} Date string in "YYYY-MM-DD" format
 */
export function formatDateToISO(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Checks if a given date is a business day
 * A business day is NOT a weekend and NOT a holiday
 *
 * @param {Date} date - Date to check
 * @param {Set<string>} [holidays] - Set of holiday dates (YYYY-MM-DD format)
 * @returns {boolean} True if it's a business day
 */
export function isBusinessDay(date, holidays = null) {
  const dayOfWeek = date.getDay()

  // Weekend check (Saturday = 6, Sunday = 0)
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return false
  }

  // Holiday check
  if (holidays) {
    const dateStr = formatDateToISO(date)
    if (holidays.has(dateStr)) {
      return false
    }
  }

  return true
}

/**
 * Gets the last business day of a month considering holidays
 *
 * @param {number} year - Year
 * @param {number} month - Month (1-12)
 * @param {Set<string>} [holidays] - Set of holiday dates
 * @returns {Date} Last business day of the month
 */
export function getLastBusinessDayOfMonth(year, month, holidays = null) {
  // Get last day of month (month is 1-indexed, so passing month gives last day)
  const lastDay = new Date(year, month, 0)

  // Move back until we find a business day
  while (!isBusinessDay(lastDay, holidays)) {
    lastDay.setDate(lastDay.getDate() - 1)
  }

  return lastDay
}

/**
 * Gets the next business day from a given date
 *
 * @param {Date} date - Starting date
 * @param {Set<string>} [holidays] - Set of holiday dates
 * @returns {Date} Next business day
 */
export function getNextBusinessDay(date, holidays = null) {
  const nextDay = new Date(date)
  nextDay.setDate(nextDay.getDate() + 1)

  while (!isBusinessDay(nextDay, holidays)) {
    nextDay.setDate(nextDay.getDate() + 1)
  }

  return nextDay
}

// ============================================================================
// CACHED HOLIDAYS (2024-2030)
// ============================================================================

// Pre-calculate holidays for common years to avoid recalculation
let cachedHolidays = null
let cachedYearRange = null

/**
 * Gets holidays with caching for common year range
 *
 * @param {number} year - Year to get holidays for
 * @returns {Set<string>} Set of holiday dates
 */
export function getCachedHolidays(year) {
  const startYear = 2024
  const endYear = 2030

  // Check if we need to recalculate
  if (cachedHolidays === null || cachedYearRange === null) {
    cachedHolidays = getHolidaysForYearRange(startYear, endYear)
    cachedYearRange = { start: startYear, end: endYear }
  }

  // If year is in cached range, return cached holidays
  if (year >= cachedYearRange.start && year <= cachedYearRange.end) {
    return cachedHolidays
  }

  // Otherwise calculate for the specific year
  return getHolidaysForYear(year)
}
