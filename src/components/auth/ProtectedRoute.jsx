import { Navigate, Outlet, useLocation } from 'react-router-dom'

import AuthLayout from './AuthLayout'
import { useAuth } from '../../hooks/useAuth'

/** Bloqueia rotas do app sem sessão Supabase. */
export default function ProtectedRoute() {
  const location = useLocation()
  const { isAuthenticated, isLoading, isSupabaseConfigured } = useAuth()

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
