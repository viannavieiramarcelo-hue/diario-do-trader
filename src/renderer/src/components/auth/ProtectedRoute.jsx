import { Navigate, Outlet, useLocation } from 'react-router-dom'

import AuthLayout from './AuthLayout'
import { useAuth } from '../../hooks/useAuth'

/**
 * Bloqueia rotas do app no runtime web sem sessão Supabase.
 * Electron continua sem login (dados locais).
 */
export default function ProtectedRoute() {
  const location = useLocation()
  const { requiresAuth, isAuthenticated, isLoading, isSupabaseConfigured } = useAuth()

  if (!requiresAuth) {
    return <Outlet />
  }

  if (isLoading) {
    return <AuthLayout title="Carregando" loading />
  }

  if (!isSupabaseConfigured) {
    return <Navigate to="/login" replace state={{ from: location, reason: 'config' }} />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
