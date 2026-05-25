import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import AuthLayout, { AuthFooterLink } from '../components/auth/AuthLayout'
import { useAuth } from '../hooks/useAuth'
import { useAuthPageGate } from '../hooks/useAuthPageGate'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signInWithPassword, clearAuthError } = useAuth()
  const { shouldRedirectHome, shouldShowLoading, shouldShowConfigError } = useAuthPageGate()

  const redirectTarget =
    location.state?.from?.pathname && location.state.from.pathname !== '/login'
      ? `${location.state.from.pathname}${location.state.from.search ?? ''}`
      : '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  if (shouldShowLoading) {
    return <AuthLayout title="Entrar" loading />
  }

  if (shouldRedirectHome) {
    return <Navigate to="/" replace />
  }

  if (shouldShowConfigError) {
    return <AuthLayout title="Entrar" configError />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    clearAuthError()

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setFormError('Informe seu e-mail.')
      return
    }
    if (!password) {
      setFormError('Informe sua senha.')
      return
    }

    setIsSubmitting(true)
    const result = await signInWithPassword({ email: trimmedEmail, password })
    setIsSubmitting(false)

    if (!result.success) {
      setFormError(result.message || 'Não foi possível entrar.')
      return
    }

    navigate(redirectTarget, { replace: true })
  }

  return (
    <AuthLayout
      title="Entrar"
      subtitle="Acesse seu diário de operações na nuvem."
      footer={
        <>
          Não tem conta? <AuthFooterLink to="/signup">Criar conta</AuthFooterLink>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError ? <p className="auth-alert auth-alert--error">{formError}</p> : null}

        <div className="form-group">
          <label htmlFor="login-email">E-mail</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-password">Senha</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Entrando...' : 'Entrar'}
        </button>

        <div className="auth-back-row">
          <AuthFooterLink to="/forgot-password">Esqueci minha senha</AuthFooterLink>
        </div>
      </form>
    </AuthLayout>
  )
}
