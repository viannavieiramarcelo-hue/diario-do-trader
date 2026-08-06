import { useCallback, useMemo } from 'react'

import { useAccountCapital } from './useAccountCapital'
import { useUserPreference } from './useUserPreference'
import { calculateMaxDrawdown, calculateStreaks } from '../utils/math'
import {
  DRAWDOWN_MODE_PREF_KEY,
  buildDrawdownDiagnosis,
  isDrawdownModeEligible,
  parseDrawdownModePreference
} from '../utils/drawdownMode'

/**
 * Preferência + elegibilidade do modo drawdown para o Diário.
 *
 * @param {Array} [trades]
 */
export function useDrawdownMode(trades = []) {
  const { accountCapital } = useAccountCapital()
  const {
    value: enabled,
    setValueAndPersist,
    loaded
  } = useUserPreference(DRAWDOWN_MODE_PREF_KEY, {
    defaultValue: false,
    parse: parseDrawdownModePreference
  })

  const dd = useMemo(
    () => calculateMaxDrawdown(Array.isArray(trades) ? trades : [], accountCapital || 0),
    [trades, accountCapital]
  )

  const streaks = useMemo(
    () => calculateStreaks(Array.isArray(trades) ? trades : []),
    [trades]
  )

  const eligible = isDrawdownModeEligible(dd)
  const diagnosis = useMemo(() => buildDrawdownDiagnosis({ dd, streaks }), [dd, streaks])

  const showBanner = loaded && (eligible || enabled)

  const setEnabled = useCallback(
    async (next) => setValueAndPersist(Boolean(next)),
    [setValueAndPersist]
  )

  return {
    enabled: Boolean(enabled),
    setEnabled,
    loaded,
    eligible,
    showBanner,
    dd,
    diagnosis
  }
}
