import { Navigate, Outlet, useLocation } from 'react-router-dom'

import AuthLayout from './AuthLayout'
import { useSubscription } from '../../hooks/useSubscription'

/** Redireciona para Configurações quando trial/assinatura expirados (paywall). */
export default function SubscriptionGate() {
  const location = useLocation()
  const { hasAppAccess, isLoading } = useSubscription()

  if (isLoading) {
    return <AuthLayout title="Carregando" loading />
  }

  if (
    hasAppAccess &&
    location.pathname === '/settings' &&
    location.state?.paywall &&
    location.state?.from &&
    location.state.from !== '/settings'
  ) {
    return <Navigate to={location.state.from} replace />
  }

  if (!hasAppAccess && location.pathname !== '/settings') {
    return (
      <Navigate
        to="/settings"
        replace
        state={{ paywall: true, from: location.pathname }}
      />
    )
  }

  return <Outlet />
}
