import PropTypes from 'prop-types'
import { CreditCard, Lock } from 'lucide-react'

import { APP_ACCESS_DENIED_MESSAGE } from '@shared/subscription/subscriptionAccessCore.js'
import { useSubscription } from '../../hooks/useSubscription'

import './SubscriptionPaywall.css'

function formatDate(isoDate) {
  if (!isoDate) return null
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })
}

export default function SubscriptionPaywall({ emphasized = false }) {
  const { access, profile, isLoading, isExpired } = useSubscription()

  if (isLoading || !isExpired) {
    return null
  }

  const trialEndedOn = formatDate(access.trial_ends_at)

  return (
    <section
      className={`subscription-paywall${emphasized ? ' subscription-paywall--emphasized' : ''}`}
      role="alert"
      aria-labelledby="subscription-paywall-title"
    >
      <div className="subscription-paywall__icon-wrap" aria-hidden="true">
        <Lock size={28} />
      </div>

      <div className="subscription-paywall__content">
        <h2 id="subscription-paywall-title" className="subscription-paywall__title">
          Seu trial gratuito terminou
        </h2>
        <p className="subscription-paywall__text">{APP_ACCESS_DENIED_MESSAGE}</p>
        {trialEndedOn && (
          <p className="subscription-paywall__meta">
            Trial encerrado em <strong>{trialEndedOn}</strong>
            {profile?.email ? (
              <>
                {' '}
                · conta <strong>{profile.email}</strong>
              </>
            ) : null}
          </p>
        )}

        <div className="subscription-paywall__actions">
          <button type="button" className="subscription-paywall__cta" disabled>
            <CreditCard size={16} />
            Assinar — em breve
          </button>
        </div>

        <p className="subscription-paywall__hint">
          A integração de pagamentos será disponibilizada em breve. Enquanto isso, um administrador
          pode reativar seu acesso via{' '}
          <code>set_user_subscription</code> no Supabase.
        </p>
      </div>
    </section>
  )
}

SubscriptionPaywall.propTypes = {
  emphasized: PropTypes.bool
}
