import { useState } from 'react'
import { Navigate } from 'react-router-dom'

import AuthLayout, { AuthFooterLink } from '../components/auth/AuthLayout'
import { useAuth } from '../hooks/useAuth'
import { useAuthPageGate } from '../hooks/useAuthPageGate'

export default function ForgotPasswordPage() {
  const { resetPasswordForEmail, clearAuthError } = useAuth()
  const { shouldRedirectHome, shouldShowLoading, shouldShowConfigError } = useAuthPageGate({
    redirectIfAuthenticated: false
  })

  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  if (shouldShowLoading) {
    return <AuthLayout title="Recuperar senha" loading />
  }

  if (shouldRedirectHome) {
    return <Navigate to="/" replace />
  }

  if (shouldShowConfigError) {
    return <AuthLayout title="Recuperar senha" configError />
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

    setIsSubmitting(true)
    const result = await resetPasswordForEmail(trimmedEmail)
    setIsSubmitting(false)

    if (!result.success) {
      setFormError(result.message || 'Não foi possível enviar o e-mail de recuperação.')
      return
    }

    setSuccessMessage(
      'Se existir uma conta com esse e-mail, enviamos instruções para redefinir sua senha.'
    )
  }

  return (
    <AuthLayout
      title="Recuperar senha"
      subtitle="Enviaremos um link para redefinir sua senha."
      footer={
        <>
          Lembrou a senha? <AuthFooterLink to="/login">Voltar ao login</AuthFooterLink>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError ? <p className="auth-alert auth-alert--error">{formError}</p> : null}
        {successMessage ? (
          <p className="auth-alert auth-alert--success">{successMessage}</p>
        ) : null}

        <div className="form-group">
          <label htmlFor="forgot-email">E-mail</label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting || Boolean(successMessage)}
            required
          />
        </div>

        {!successMessage ? (
          <button type="submit" className="auth-submit" disabled={isSubmitting}>
            {isSubmitting ? 'Enviando...' : 'Enviar link'}
          </button>
        ) : null}
      </form>
    </AuthLayout>
  )
}
