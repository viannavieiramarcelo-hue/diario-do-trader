import { useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Shield } from 'lucide-react'

import {
  ACCOUNT_DELETION_NOTICE,
  DATA_RETENTION_ITEMS
} from '@shared/dataRetentionPolicy.js'
import { useAuth } from '../../hooks/useAuth'
import { useSettingsActionModals } from '../../hooks/useSettingsActionModals'
import { deleteMyAccount } from '../../services/accountService'
import { SettingsConfirmModal, SettingsNotifyModal } from './SettingsActionModals'

function SettingsDataRetentionSection({ loaded }) {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const [isActionLoading, setIsActionLoading] = useState(false)
  const {
    confirmModal,
    notifyModal,
    showConfirmation,
    closeConfirmModal,
    closeNotifyModal,
    showNotification
  } = useSettingsActionModals()

  const handleDeleteAccount = async () => {
    if (isActionLoading || !loaded) return

    const firstConfirm = await showConfirmation({
      title: 'Excluir conta permanentemente?',
      message:
        `${ACCOUNT_DELETION_NOTICE}\n\nDeseja continuar?`,
      type: 'danger',
      confirmText: 'Continuar',
      cancelText: 'Cancelar'
    })

    if (!firstConfirm) return

    const finalConfirm = await showConfirmation({
      title: 'Confirmação final',
      message:
        'Esta ação é irreversível.\n\nTodos os trades, dados fiscais, preferências e imagens serão apagados.',
      type: 'danger',
      confirmText: 'Excluir minha conta',
      cancelText: 'Voltar'
    })

    if (!finalConfirm) return

    setIsActionLoading(true)

    try {
      const result = await deleteMyAccount()

      if (!result.success) {
        showNotification(
          'Erro',
          result.message || 'Não foi possível excluir a conta.',
          'error'
        )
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
      setIsActionLoading(false)
    }
  }

  return (
    <>
      <section className="settings-section">
        <div className="settings-section-header">
          <Shield size={16} />
          <span>Privacidade e retenção</span>
        </div>

        <div className="settings-card">
          <p className="backup-desc settings-retention-intro">
            Resumo de quanto tempo cada tipo de dado permanece no Diário do Trader (projeto Supabase
            da sua conta).
          </p>

          <ul className="settings-retention-list">
            {DATA_RETENTION_ITEMS.map((item) => (
              <li key={item.id} className="settings-retention-item">
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-header danger">
          <AlertTriangle size={16} />
          <span>Zona de perigo</span>
        </div>

        <div className="settings-card danger-card">
          <div className="danger-content">
            <div className="danger-text">
              <h3>Excluir conta e todos os dados</h3>
              <p>{ACCOUNT_DELETION_NOTICE}</p>
            </div>
            <button
              type="button"
              className="btn-danger"
              onClick={handleDeleteAccount}
              disabled={!loaded || isActionLoading}
            >
              {isActionLoading ? 'Excluindo...' : 'Excluir conta'}
            </button>
          </div>
        </div>
      </section>

      <SettingsConfirmModal
        modal={confirmModal}
        onClose={closeConfirmModal}
        isActionLoading={isActionLoading}
      />
      <SettingsNotifyModal modal={notifyModal} onClose={closeNotifyModal} />
    </>
  )
}

SettingsDataRetentionSection.propTypes = {
  loaded: PropTypes.bool.isRequired
}

export default SettingsDataRetentionSection
