import PropTypes from 'prop-types'
import { Clock3, Sparkles } from 'lucide-react'

import { useSubscription } from '../../hooks/useSubscription'

function formatDateTime(isoDate) {
  if (!isoDate) return '—'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function SettingsSubscriptionSection({ loaded }) {
  const {
    access,
    hasAppAccess,
    isTrialing,
    trialDaysRemaining,
    subscriptionStatusLabel,
    isLoading
  } = useSubscription()

  if (!loaded || isLoading || !hasAppAccess) {
    return null
  }

  return (
    <section className="settings-section">
      <div className="settings-section-header">
        {isTrialing ? <Clock3 size={16} /> : <Sparkles size={16} />}
        <span>Assinatura</span>
      </div>

      <div className="settings-card settings-subscription-card">
        <div className="settings-profile-row">
          <span className="settings-profile-label">Status</span>
          <span className="settings-profile-badge">{subscriptionStatusLabel}</span>
        </div>

        {isTrialing ? (
          <>
            <p className="backup-desc settings-subscription-description">
              Você está no <strong>trial gratuito de 7 dias</strong> com acesso completo ao app.
              Restam <strong>{trialDaysRemaining}</strong> dia(s).
            </p>
            <div className="settings-profile-row">
              <span className="settings-profile-label">Trial até</span>
              <span className="settings-profile-value">{formatDateTime(access.trial_ends_at)}</span>
            </div>
          </>
        ) : (
          <p className="backup-desc settings-subscription-description">
            Assinatura ativa — acesso completo ao Diário do Trader.
            {access.current_period_ends_at ? (
              <>
                {' '}
                Período atual até{' '}
                <strong>{formatDateTime(access.current_period_ends_at)}</strong>.
              </>
            ) : null}
          </p>
        )}

        <p className="settings-subscription-note">
          Após o trial, será necessária uma assinatura mensal para continuar usando o app. O ATLAS
          continua via sua chave Gemini (BYOK).
        </p>
      </div>
    </section>
  )
}

SettingsSubscriptionSection.propTypes = {
  loaded: PropTypes.bool.isRequired
}
