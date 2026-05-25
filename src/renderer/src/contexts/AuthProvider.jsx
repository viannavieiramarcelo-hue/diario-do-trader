import { useState, useCallback, useEffect, useMemo } from 'react'
import PropTypes from 'prop-types'

import { AuthContext } from './authContext'
import {
  assertSupabaseConfigured,
  formatSupabaseAuthError,
  isSupabaseConfigured,
  supabase
} from '../lib/supabaseClient'
import { getAuthRedirectUrl } from '../lib/authRedirect'
import { clearSignedUrlCache } from '../services/mediaService'
import { isWebRuntime } from '../services/runtime'
import { logger } from '../utils'

function authOk(data = null) {
  return { success: true, data, message: null }
}

function authFail(message, data = null) {
  return { success: false, data, message }
}

/**
 * Sessão Supabase Auth no runtime web; bypass no Electron (usuário local).
 */
export default function AuthProvider({ children }) {
  const requiresAuth = isWebRuntime()

  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(requiresAuth)
  const [authError, setAuthError] = useState(null)

  useEffect(() => {
    if (!requiresAuth) {
      setIsLoading(false)
      return undefined
    }

    if (!isSupabaseConfigured) {
      setIsLoading(false)
      setAuthError('Supabase não configurado. Verifique VITE_SUPABASE_* no .env.')
      return undefined
    }

    let active = true

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          logger.error('AuthProvider: erro ao obter sessão', error)
          setAuthError(formatSupabaseAuthError(error))
        }
        setSession(data.session)
        setUser(data.session?.user ?? null)
      })
      .catch((err) => {
        if (!active) return
        logger.error('AuthProvider: falha inesperada ao obter sessão', err)
        setAuthError(formatSupabaseAuthError(err))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setAuthError(null)
      setIsLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [requiresAuth])

  const clearAuthError = useCallback(() => {
    setAuthError(null)
  }, [])

  const signInWithPassword = useCallback(async ({ email, password }) => {
    if (!requiresAuth) return authOk({ skipped: true })

    try {
      assertSupabaseConfigured('Autenticação')
      setAuthError(null)

      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(email ?? '').trim(),
        password: String(password ?? '')
      })

      if (error) {
        const message = formatSupabaseAuthError(error)
        setAuthError(message)
        return authFail(message)
      }

      return authOk(data)
    } catch (err) {
      const message = formatSupabaseAuthError(err)
      setAuthError(message)
      return authFail(message)
    }
  }, [requiresAuth])

  const signUp = useCallback(async ({ email, password }) => {
    if (!requiresAuth) return authOk({ skipped: true })

    try {
      assertSupabaseConfigured('Cadastro')
      setAuthError(null)

      const redirectTo = getAuthRedirectUrl()

      const { data, error } = await supabase.auth.signUp({
        email: String(email ?? '').trim(),
        password: String(password ?? ''),
        options: redirectTo ? { emailRedirectTo: redirectTo } : undefined
      })

      if (error) {
        const message = formatSupabaseAuthError(error)
        setAuthError(message)
        return authFail(message)
      }

      return authOk(data)
    } catch (err) {
      const message = formatSupabaseAuthError(err)
      setAuthError(message)
      return authFail(message)
    }
  }, [requiresAuth])

  const signOut = useCallback(async () => {
    if (!requiresAuth) return authOk({ skipped: true })

    try {
      assertSupabaseConfigured('Autenticação')
      setAuthError(null)

      const { error } = await supabase.auth.signOut()
      if (error) {
        const message = formatSupabaseAuthError(error)
        setAuthError(message)
        return authFail(message)
      }

      setSession(null)
      setUser(null)
      clearSignedUrlCache()
      return authOk()
    } catch (err) {
      const message = formatSupabaseAuthError(err)
      setAuthError(message)
      return authFail(message)
    }
  }, [requiresAuth])

  const resetPasswordForEmail = useCallback(async (email) => {
    if (!requiresAuth) return authOk({ skipped: true })

    try {
      assertSupabaseConfigured('Recuperação de senha')
      setAuthError(null)

      const redirectTo = getAuthRedirectUrl()

      const { error } = await supabase.auth.resetPasswordForEmail(
        String(email ?? '').trim(),
        redirectTo ? { redirectTo } : undefined
      )

      if (error) {
        const message = formatSupabaseAuthError(error)
        setAuthError(message)
        return authFail(message)
      }

      return authOk()
    } catch (err) {
      const message = formatSupabaseAuthError(err)
      setAuthError(message)
      return authFail(message)
    }
  }, [requiresAuth])

  const value = useMemo(
    () => ({
      requiresAuth,
      isSupabaseConfigured: requiresAuth ? isSupabaseConfigured : true,
      isAuthenticated: requiresAuth ? Boolean(session?.user) : true,
      isLoading,
      session,
      user,
      authError,
      clearAuthError,
      signInWithPassword,
      signUp,
      signOut,
      resetPasswordForEmail
    }),
    [
      requiresAuth,
      session,
      user,
      isLoading,
      authError,
      clearAuthError,
      signInWithPassword,
      signUp,
      signOut,
      resetPasswordForEmail
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired
}
