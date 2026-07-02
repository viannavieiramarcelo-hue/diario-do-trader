import { useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Clock3,
  Cloud,
  Mail,
  Sparkles,
  Trash2,
  User,
  UserCog
} from 'lucide-react'

import { ACCOUNT_DELETION_NOTICE } from '@shared/dataRetentionPolicy.js'
import { useAuth } from '../../hooks/useAuth'
import { useSubscription } from '../../hooks/useSubscription'
import { useSettingsActionModals } from '../../hooks/useSettingsActionModals'
import { deleteMyAccount } from '../../services/accountService'
import { SettingsConfirmModal, SettingsNotifyModal } from './SettingsActionModals'
import './SettingsContaSection.css'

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

function resolveAccountStatus(
  loaded,
  isLoading,
  hasAppAccess,
  isTrialing,
  subscriptionStatusLabel
) {
  if (!loaded || isLoading) return { label: 'Carregando…', tone: 'neutral' }
  if (!hasAppAccess) return { label: 'Acesso limitado', tone: 'off' }
  if (isTrialing) return { label: `Trial · ${subscriptionStatusLabel}`, tone: 'warn' }
  return { label: subscriptionStatusLabel || 'Conta ativa', tone: 'on' }
}

export default function SettingsContaSection({ profile, loaded, minimal = false }) {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const {
    access,
    hasAppAccess,
    isTrialing,
    trialDaysRemaining,
    subscriptionStatusLabel,
    isLoading
  } = useSubscription()

  const [isDeleting, setIsDeleting] = useState(false)

  const {
    confirmModal,
    notifyModal,
    showConfirmation,
    closeConfirmModal,
    closeNotifyModal,
    showNotification
  } = useSettingsActionModals()

  const status = resolveAccountStatus(
    loaded,
    isLoading,
    hasAppAccess,
    isTrialing,
    subscriptionStatusLabel
  )

  const handleDeleteAccount = async () => {
    if (isDeleting || !loaded) return

    const firstConfirm = await showConfirmation({
      title: 'Excluir conta permanentemente?',
      type: 'danger',
      variant: 'account-delete',
      prompt: 'Esta decisão afeta todos os dados ligados à sua conta.',
      items: [
        'Conta e autenticação',
        'Operações e diário',
        'Dados fiscais (DARF e pregão)',
        'Preferências e imagens'
      ],
      tip: 'Esta ação é irreversível e não pode ser desfeita.',
      confirmText: 'Continuar',
      cancelText: 'Cancelar'
    })

    if (!firstConfirm) return

    const finalConfirm = await showConfirmation({
      title: 'Excluir minha conta agora?',
      type: 'danger',
      variant: 'account-delete-final',
      message:
        'Esta ação é irreversível.\n\nTodos os trades, dados fiscais, preferências e imagens serão apagados de forma permanente.',
      confirmText: 'Excluir minha conta',
      cancelText: 'Voltar'
    })

    if (!finalConfirm) return

    setIsDeleting(true)

    try {
      const result = await deleteMyAccount()

      if (!result.success) {
        showNotification('Erro', result.message || 'Não foi possível excluir a conta.', 'error')
        return
      }

      await signOut()
      navigate('/login', { replace: true })
      showNotification(
        'Conta excluída',
        'Sua conta e todos os dados associados foram removidos.',
        'success'
      )
    } catch (error) {
      console.error(error)
      showNotification('Erro', 'Erro inesperado ao excluir conta.', 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  if (!profile) return null

  return (
    <>
      <section className={`settings-section conta-panel ${minimal ? 'conta-panel--minimal' : ''}`}>
        <div className="conta-panel__card">
          <header className="conta-panel__hero">
            <div className="conta-panel__badge" aria-hidden="true">
              <UserCog size={22} strokeWidth={1.75} />
            </div>

            <div className="conta-panel__hero-text">
              <h2 className="conta-panel__title">Minha Conta</h2>
              <p className="conta-panel__subtitle">
                Perfil, assinatura e dados sincronizados na nuvem.
              </p>
            </div>

            {!minimal && (
              <span
                className={`conta-panel__status conta-panel__status--${status.tone}`}
                role="status"
              >
                <span className="conta-panel__status-dot" aria-hidden="true" />
                {status.label}
              </span>
            )}
          </header>

          <div className={`conta-panel__body ${minimal ? 'conta-panel__body--single' : ''}`}>
            <div className="conta-panel__block">
              <h3 className="conta-panel__section-title">Perfil</h3>

              <dl className="conta-panel__profile">
                <div className="conta-panel__profile-row">
                  <dt>
                    <Mail size={14} aria-hidden="true" />
                    E-mail
                  </dt>
                  <dd>{profile.email || '—'}</dd>
                </div>

                {profile.full_name && (
                  <div className="conta-panel__profile-row">
                    <dt>
                      <User size={14} aria-hidden="true" />
                      Nome
                    </dt>
                    <dd>{profile.full_name}</dd>
                  </div>
                )}
              </dl>
            </div>

            {!minimal && hasAppAccess && (
              <div className="conta-panel__block">
                <h3 className="conta-panel__section-title">
                  {isTrialing ? (
                    <>
                      <Clock3 size={14} aria-hidden="true" /> Assinatura
                    </>
                  ) : (
                    <>
                      <Sparkles size={14} aria-hidden="true" /> Assinatura
                    </>
                  )}
                </h3>

                {loaded && !isLoading ? (
                  <div className="conta-panel__subscription">
                    <div className="conta-panel__subscription-badge">{subscriptionStatusLabel}</div>

                    {isTrialing ? (
                      <>
                        <p className="conta-panel__subscription-text">
                          Trial gratuito de <strong>7 dias</strong> com acesso completo. Restam{' '}
                          <strong>{trialDaysRemaining}</strong> dia(s).
                        </p>
                        <div className="conta-panel__subscription-meta">
                          <span>Trial até</span>
                          <strong>{formatDateTime(access.trial_ends_at)}</strong>
                        </div>
                      </>
                    ) : (
                      <p className="conta-panel__subscription-text">
                        Acesso completo ao Diário do Trader.
                        {access.current_period_ends_at ? (
                          <>
                            {' '}
                            Período atual até{' '}
                            <strong>{formatDateTime(access.current_period_ends_at)}</strong>.
                          </>
                        ) : null}
                      </p>
                    )}

                    <p className="conta-panel__subscription-note">
                      Após o trial, assinatura mensal necessária. O ATLAS continua via chave Gemini
                      (BYOK).
                    </p>
                  </div>
                ) : (
                  <p className="conta-panel__subscription-text">Carregando assinatura…</p>
                )}
              </div>
            )}

            {!minimal && (
              <div className="conta-panel__block conta-panel__block--data">
                <h3 className="conta-panel__section-title">
                  <Cloud size={14} aria-hidden="true" /> Dados na nuvem
                </h3>

                <p className="conta-panel__data-lead">
                  Trades e preferências são salvos automaticamente na sua conta e sincronizados
                  entre dispositivos.
                </p>
              </div>
            )}
          </div>
        </div>

        {!minimal && (
          <div className="conta-panel__danger">
            <div className="conta-panel__danger-head">
              <AlertTriangle size={18} aria-hidden="true" />
              <div>
                <h3>Zona de perigo</h3>
                <p>{ACCOUNT_DELETION_NOTICE}</p>
              </div>
            </div>

            <button
              type="button"
              className="conta-panel__danger-btn"
              onClick={() => void handleDeleteAccount()}
              disabled={!loaded || isDeleting}
            >
              <Trash2 size={15} />
              {isDeleting ? 'Excluindo…' : 'Excluir conta'}
            </button>
          </div>
        )}
      </section>

      <SettingsConfirmModal
        modal={confirmModal}
        onClose={closeConfirmModal}
        isActionLoading={isDeleting}
      />
      <SettingsNotifyModal modal={notifyModal} onClose={closeNotifyModal} />
    </>
  )
}

SettingsContaSection.propTypes = {
  profile: PropTypes.shape({
    email: PropTypes.string,
    full_name: PropTypes.string
  }),
  loaded: PropTypes.bool.isRequired,
  minimal: PropTypes.bool
}
