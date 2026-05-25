import { isWebRuntime } from '../services/runtime'

/**
 * URL base para redirects de e-mail (signup, reset de senha) no Supabase Auth.
 * @returns {string | undefined}
 */
export function getAuthRedirectUrl() {
  if (typeof window === 'undefined') return undefined

  const origin = window.location.origin

  if (isWebRuntime()) {
    return `${origin}/`
  }

  return `${origin}/#/`
}
