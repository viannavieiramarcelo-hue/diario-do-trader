import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import AuthLayout, { AuthFooterLink } from '../components/auth/AuthLayout'
import { useAuth } from '../hooks/useAuth'
import { useAuthPageGate } from '../hooks/useAuthPageGate'

const MIN_PASSWORD_LENGTH = 6

export default function SignupPage() {
  const navigate = useNavigate()
  const { signUp, clearAuthError } = useAuth()
  const { shouldRedirectHome, shouldShowLoading, shouldShowConfigError } = useAuthPageGate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  if (shouldShowLoading) {
    return <AuthLayout title="Criar conta" loading />
  }

  if (shouldRedirectHome) {
    return <Navigate to="/" replace />
  }

  if (shouldShowConfigError) {
    return <AuthLayout title="Criar conta" configError />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setSuccessMessage('')
    clearAuthError()

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setFormError('Informe seu e-mail.')
      return
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setFormError(`A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
      return
    }
    if (password !== confirmPassword) {
      setFormError('As senhas não coincidem.')
      return
    }

    setIsSubmitting(true)
    const result = await signUp({ email: trimmedEmail, password })
    setIsSubmitting(false)

    if (!result.success) {
      setFormError(result.message || 'Não foi possível criar a conta.')
      return
    }

    if (result.data?.session) {
      navigate('/', { replace: true })
      return
    }

    setSuccessMessage(
      'Conta criada! Se a confirmação por e-mail estiver ativa, verifique sua caixa de entrada antes de entrar.'
    )
  }

  return (
    <AuthLayout
      title="Criar conta"
      subtitle="Comece a registrar suas operações com segurança."
      footer={
        <>
          Já tem conta? <AuthFooterLink to="/login">Entrar</AuthFooterLink>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError ? <p className="auth-alert auth-alert--error">{formError}</p> : null}
        {successMessage ? (
          <p className="auth-alert auth-alert--success">{successMessage}</p>
        ) : null}

        <div className="form-group">
          <label htmlFor="signup-email">E-mail</label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting || Boolean(successMessage)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="signup-password">Senha</label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting || Boolean(successMessage)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="signup-confirm-password">Confirmar senha</label>
          <input
            id="signup-confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={isSubmitting || Boolean(successMessage)}
            required
          />
        </div>

        {!successMessage ? (
          <button type="submit" className="auth-submit" disabled={isSubmitting}>
            {isSubmitting ? 'Criando conta...' : 'Criar conta'}
          </button>
        ) : (
          <button
            type="button"
            className="auth-submit"
            onClick={() => navigate('/login', { replace: true })}
          >
            Ir para o login
          </button>
        )}
      </form>
    </AuthLayout>
  )
}
