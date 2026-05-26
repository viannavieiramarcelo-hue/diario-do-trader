import { useState } from 'react'
import PropTypes from 'prop-types'
import { Cloud, Download } from 'lucide-react'

import { api } from '../../services/apiClient'
import { useSettingsActionModals } from '../../hooks/useSettingsActionModals'
import { SettingsNotifyModal } from './SettingsActionModals'

function SettingsWebDataSection({ loaded }) {
  const [isActionLoading, setIsActionLoading] = useState(false)
  const {
    notifyModal,
    showNotification,
    closeNotifyModal
  } = useSettingsActionModals()

  const handleExportBackup = async () => {
    if (isActionLoading) return
    setIsActionLoading(true)

    try {
      const result = await api.settings.exportFull()
      if (result.success) {
        showNotification(
          'Backup Exportado',
          `Arquivo ${result.filename ?? result.path} baixado (${result.tradeCount ?? 0} operações).`,
          'success'
        )
      } else if (!result.canceled) {
        showNotification(
          'Erro',
          `Erro ao exportar backup: ${result.error ?? result.message ?? 'desconhecido'}`,
          'error'
        )
      }
    } catch (error) {
      console.error(error)
      showNotification('Erro', 'Erro inesperado ao exportar backup.', 'error')
    } finally {
      setIsActionLoading(false)
    }
  }

  return (
    <>
      <section className="settings-section">
        <div className="settings-section-header">
          <Cloud size={16} />
          <span>Dados na nuvem</span>
        </div>

        <div className="settings-card settings-cloud-card">
          <p className="backup-desc">
            Seus trades e preferências são salvos automaticamente na sua conta. Você pode baixar uma
            cópia em JSON a qualquer momento. Backup .zip completo (com mídias) está disponível no
            app desktop.
          </p>
        </div>

        <div className="manual-backup-grid settings-web-export-grid">
          <button
            type="button"
            className="settings-card hover-card settings-card-button"
            onClick={handleExportBackup}
            disabled={!loaded || isActionLoading}
          >
            <div className="manual-card-content">
              <div className="icon-box-blue">
                <Download size={24} />
              </div>
              <div className="manual-text">
                <h3>Exportar dados (JSON)</h3>
                <p>Baixa trades e preferências da sua conta para um arquivo .json.</p>
              </div>
            </div>
          </button>
        </div>
      </section>

      <SettingsNotifyModal modal={notifyModal} onClose={closeNotifyModal} />
    </>
  )
}

SettingsWebDataSection.propTypes = {
  loaded: PropTypes.bool.isRequired
}

export default SettingsWebDataSection
