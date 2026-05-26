import { useAuth } from './useAuth'

/**
 * Gate comum para páginas públicas de auth (login, cadastro, recuperação).
 * @param {{ redirectIfAuthenticated?: boolean }} [options]
 */
export function useAuthPageGate({ redirectIfAuthenticated = true } = {}) {
  const auth = useAuth()

  return {
    ...auth,
    shouldRedirectHome:
      !auth.requiresAuth || (redirectIfAuthenticated && auth.isAuthenticated),
    shouldShowLoading: auth.requiresAuth && auth.isLoading,
    shouldShowConfigError: auth.requiresAuth && !auth.isSupabaseConfigured
  }
}
