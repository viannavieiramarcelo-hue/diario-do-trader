import { useState } from 'react'
import PropTypes from 'prop-types'
import {
  AlertTriangle,
  Download,
  FolderOpen,
  RefreshCw,
  ShieldCheck,
  Trash2
} from 'lucide-react'

import { api } from '../../services/apiClient'
import { useSettingsActionModals } from '../../hooks/useSettingsActionModals'
import {
  SettingsConfirmModal,
  SettingsNotifyModal
} from './SettingsActionModals'

function SettingsDesktopBackupSection({ settings, loaded }) {
  const [isActionLoading, setIsActionLoading] = useState(false)
  const [migrationModal, setMigrationModal] = useState({
    open: false,
    oldPath: '',
    newPath: ''
  })

  const {
    confirmModal,
    notifyModal,
    showNotification,
    showConfirmation,
    closeConfirmModal,
    closeNotifyModal
  } = useSettingsActionModals()

  const handleExportBackup = async () => {
    if (isActionLoading) return
    setIsActionLoading(true)

    try {
      const result = await api.settings.exportFull()
      if (result.success) {
        showNotification('Backup Exportado', `Arquivo salvo em:\n${result.path}`, 'success')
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

  const handleImportBackup = async () => {
    if (isActionLoading) return

    const confirmed = await showConfirmation({
      title: 'Importar Backup',
      message:
        'ATENÇÃO: Importar um backup substituirá TODOS os dados atuais. Esta ação não pode ser desfeita.\n\nDeseja continuar?',
      type: 'warning',
      confirmText: 'Importar',
      cancelText: 'Cancelar'
    })

    if (!confirmed) return

    setIsActionLoading(true)
    try {
      const result = await api.settings.importFull()
      if (result.success) {
        showNotification(
          'Sucesso',
          'Backup importado com sucesso! O aplicativo será recarregado.',
          'success'
        )
        setTimeout(() => window.location.reload(), 1500)
      } else if (!result.canceled) {
        showNotification(
          'Erro',
          `Erro ao importar backup: ${result.error ?? result.message ?? 'desconhecido'}`,
          'error'
        )
      }
    } catch (error) {
      console.error(error)
      showNotification('Erro', 'Erro inesperado ao importar backup.', 'error')
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleClearDatabase = async () => {
    if (isActionLoading) return

    const confirmed1 = await showConfirmation({
      title: 'Limpar Banco de Dados',
      message:
        'PERIGO: Você está prestes a APAGAR TODOS OS REGISTROS do banco de dados.\n\nUm backup de segurança será criado automaticamente.',
      type: 'danger',
      confirmText: 'Continuar',
      cancelText: 'Cancelar'
    })

    if (!confirmed1) return

    const confirmed2 = await showConfirmation({
      title: 'Confirmação Final',
      message: 'Tem certeza absoluta? Esta ação é irreversível.',
      type: 'danger',
      confirmText: 'Sim, Apagar Tudo',
      cancelText: 'Voltar'
    })

    if (!confirmed2) return

    setIsActionLoading(true)
    try {
      const result = await api.settings.clearDatabase()
      if (result.success) {
        showNotification(
          'Banco Limpo',
          `Banco de dados limpo com sucesso!\n\nBackup salvo em:\n${result.backupPath}`,
          'success'
        )
        setTimeout(() => window.location.reload(), 2000)
      } else {
        showNotification(
          'Erro',
          `Erro ao limpar banco de dados: ${result.error ?? result.message ?? 'desconhecido'}`,
          'error'
        )
      }
    } catch (error) {
      console.error(error)
      showNotification('Erro', 'Erro inesperado ao limpar banco de dados.', 'error')
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleSelectBackupFolder = async () => {
    try {
      const result = await api.settings.selectBackupFolder()

      if (result.canceled || result.noChange) return

      if (result.needsMigration) {
        setMigrationModal({
          open: true,
          oldPath: result.oldPath,
          newPath: result.newPath
        })
      }
    } catch (error) {
      console.error('Erro ao selecionar pasta:', error)
    }
  }

  const handleMigration = async (action) => {
    const { oldPath, newPath } = migrationModal
    setIsActionLoading(true)

    try {
      if (action !== 'keep') {
        await api.settings.migrateBackups(oldPath, newPath, action)
      }

      await api.settings.confirmBackupFolder(newPath)
      setMigrationModal({ open: false, oldPath: '', newPath: '' })

      const actionMsg =
        action === 'move' ? 'movidos' : action === 'delete' ? 'excluídos' : 'mantidos'
      showNotification(
        'Pasta alterada',
        `Pasta de backup atualizada.\nBackups antigos: ${actionMsg}.`,
        'success'
      )
    } catch (error) {
      console.error('Erro na migração:', error)
      showNotification('Erro', `Erro durante a migração: ${error.message}`, 'error')
    } finally {
      setIsActionLoading(false)
    }
  }

  return (
    <>
      <section className="settings-section">
        <div className="settings-section-header">
          <ShieldCheck size={16} />
          <span>Backup e Restauração</span>
        </div>

        <div className="settings-card auto-backup-card">
          <div className="backup-header-row">
            <div className="icon-badge-box">
              <ShieldCheck size={24} className="shield-icon" />
            </div>
            <div className="backup-info-col">
              <div className="backup-title-row">
                <h3>Backup Automático Ativo</h3>
                <span className="badge-protected">Protegido</span>
              </div>
              <p className="backup-desc">
                O sistema verifica mudanças nos seus dados <strong>ao iniciar o aplicativo</strong>{' '}
                e a cada <strong>{settings.backup_interval_hours} horas</strong>. Um novo backup só
                é criado se houver alterações desde o último.
              </p>
            </div>
          </div>

          <div className="backup-config-row">
            <div className="input-group-folder">
              <label>
                <FolderOpen size={12} /> LOCAL DE SALVAMENTO AUTOMÁTICO
              </label>
              <div className="folder-input-wrapper">
                <input
                  type="text"
                  readOnly
                  value={settings.backup_location || (loaded ? 'Não configurado' : 'Carregando...')}
                />
                <button
                  type="button"
                  className="btn-secundario small"
                  onClick={handleSelectBackupFolder}
                  disabled={!loaded || isActionLoading}
                >
                  Alterar Pasta
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="settings-section">
        <div className="manual-backup-grid">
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
                <h3>Gerar Backup Manual</h3>
                <p>Cria um arquivo .zip com todos os dados atuais.</p>
              </div>
            </div>
          </button>

          <button
            type="button"
            className="settings-card hover-card settings-card-button"
            onClick={handleImportBackup}
            disabled={!loaded || isActionLoading}
          >
            <div className="manual-card-content">
              <div className="icon-box-orange">
                <RefreshCw size={24} />
              </div>
              <div className="manual-text">
                <h3>Restaurar Backup</h3>
                <p>Restaura dados de um arquivo .zip (sobrescreve tudo).</p>
              </div>
            </div>
          </button>
        </div>
      </section>

      <section className="settings-section danger-zone">
        <div className="settings-section-header danger">
          <AlertTriangle size={16} />
          <span>Zona de Perigo</span>
        </div>

        <div className="settings-card danger-card">
          <div className="danger-content">
            <div className="icon-box-red">
              <Trash2 size={24} />
            </div>
            <div className="danger-text">
              <h3>Resetar Banco de Dados</h3>
              <p>
                Apaga permanentemente todas as operações e configurações.
                <br />
                Esta ação é irreversível (mas cria um backup de segurança antes).
              </p>
            </div>
            <button
              type="button"
              className="btn-danger"
              onClick={handleClearDatabase}
              disabled={!loaded || isActionLoading}
            >
              Limpar Tudo
            </button>
          </div>
        </div>
      </section>

      {migrationModal.open && (
        <div
          className="migration-modal-overlay"
          onClick={() => setMigrationModal({ open: false, oldPath: '', newPath: '' })}
        >
          <div className="migration-modal" onClick={(e) => e.stopPropagation()}>
            <div className="migration-modal-header">
              <h3>Migrar Backups?</h3>
            </div>
            <div className="migration-modal-body">
              <p>Você alterou o local de salvamento de:</p>
              <div className="migration-path old">{migrationModal.oldPath}</div>
              <p>Para:</p>
              <div className="migration-path new">{migrationModal.newPath}</div>
              <p className="migration-question">
                O que deseja fazer com os backups existentes no local antigo?
              </p>
            </div>
            <div className="migration-modal-actions">
              <button
                type="button"
                className="btn-outline-primary"
                onClick={() => handleMigration('move')}
                disabled={isActionLoading}
              >
                Mover Backups
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => handleMigration('delete')}
                disabled={isActionLoading}
              >
                Excluir Antigos
              </button>
              <button
                type="button"
                className="btn-secundario"
                onClick={() => handleMigration('keep')}
                disabled={isActionLoading}
              >
                Manter Ambos
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsConfirmModal
        modal={confirmModal}
        onClose={closeConfirmModal}
        isActionLoading={isActionLoading}
      />
      <SettingsNotifyModal modal={notifyModal} onClose={closeNotifyModal} />
    </>
  )
}

SettingsDesktopBackupSection.propTypes = {
  settings: PropTypes.shape({
    backup_location: PropTypes.string,
    backup_interval_hours: PropTypes.number
  }).isRequired,
  loaded: PropTypes.bool.isRequired
}

export default SettingsDesktopBackupSection
