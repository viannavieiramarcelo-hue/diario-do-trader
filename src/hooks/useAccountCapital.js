import { useUserPreference } from './useUserPreference'

/**
 * Capital inicial da conta (`account_capital`) para métricas de performance.
 */
export function useAccountCapital() {
  const { value, loaded } = useUserPreference('account_capital', {
    defaultValue: 0,
    parse: (raw) => {
      const n = parseFloat(raw)
      return Number.isFinite(n) ? n : 0
    }
  })

  return { accountCapital: value, loaded }
}
