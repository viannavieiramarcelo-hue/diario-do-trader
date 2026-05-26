import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'

import { getSupabaseConfigHelpMessage } from '../../lib/supabaseClient.js'
import './AuthLayout.css'

function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  loading = false,
  configError = false
}) {
  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card auth-card--center">
          <p className="auth-loading">Carregando...</p>
        </div>
      </div>
    )
  }

  if (configError) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <header className="auth-header">
            <p className="auth-brand">Diário do Trader</p>
            <h1 className="auth-title">Configuração necessária</h1>
          </header>
          <p className="auth-alert auth-alert--error">{getSupabaseConfigHelpMessage()}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <header className="auth-header">
          <p className="auth-brand">Diário do Trader</p>
          <h1 className="auth-title">{title}</h1>
          {subtitle ? <p className="auth-subtitle">{subtitle}</p> : null}
        </header>

        {children}

        {footer ? <footer className="auth-footer">{footer}</footer> : null}
      </div>
    </div>
  )
}

AuthLayout.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  children: PropTypes.node,
  footer: PropTypes.node,
  loading: PropTypes.bool,
  configError: PropTypes.bool
}

export function AuthFooterLink({ to, children }) {
  return (
    <Link to={to} className="auth-link">
      {children}
    </Link>
  )
}

AuthFooterLink.propTypes = {
  to: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired
}

export default AuthLayout
