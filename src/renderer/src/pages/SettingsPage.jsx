import { useState, useEffect } from 'react'
import {
  ShieldCheck,
  FolderOpen,
  Download,
  RefreshCw,
  Trash2,
  AlertTriangle,
  DollarSign,
  Percent,
  User,
  Cloud
} from 'lucide-react'
import { api } from '../services/apiClient'
import { useSettingsPage } from '../hooks/useSettingsPage'
import './SettingsPage.css'

function SettingsPage() {
  const { settings, profile, loaded, loadError, isWeb, isDesktop, savePreference } =
    useSettingsPage()

  const [capitalInput, setCapitalInput] = useState('')
  const [capitalSaved, setCapitalSaved] = useState(false)
  const [dailyLimitInput, setDailyLimitInput] = useState('')
  const [dailyLimitSaved, setDailyLimitSaved] = useState(false)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [apiKeySaved, setApiKeySaved] = useState(false)
  const [isActionLoading, setIsActionLoading] = useState(false)

  const [migrationModal, setMigrationModal] = useState({
    open: false,
    oldPath: '',
    newPath: ''
  })

  const [confirmModal, setConfirmModal] = useState({
    open: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    onConfirm: null,
    showCancel: true
  })

  const [notifyModal, setNotifyModal] = useState({
    open: false,
    title: '',
    message: '',
    type: 'success'
  })

  useEffect(() => {
    if (!loaded) return

    const capital = settings.account_capital || 0
    setCapitalInput(capital > 0 ? capital.toString() : '')

    const dlim = settings.daily_risk_limit_pct
    setDailyLimitInput(dlim != null && dlim > 0 ? String(dlim) : '')

    if (isDesktop) {
      setApiKeyInput(settings.gemini_api_key || '')
    }
  }, [loaded, settings, isDesktop])

  const showNotification = (title, message, type = 'success') => {
    setNotifyModal({ open: true, title, message, type })
  }

  const showConfirmation = (config) => {
    return new Promise((resolve) => {
      setConfirmModal({
        open: true,
        title: config.title || 'Confirmar',
        message: config.message || '',
        type: config.type || 'warning',
        confirmText: config.confirmText || 'Confirmar',
        cancelText: config.cancelText || 'Cancelar',
        showCancel: config.showCancel !== false,
        onConfirm: () => {
          setConfirmModal((prev) => ({ ...prev, open: false }))
          resolve(true)
        }
      })
    })
  }

  const closeConfirmModal = () => {
    setConfirmModal((prev) => ({ ...prev, open: false }))
  }

  const handleExportBackup = async () => {
    if (isActionLoading) return
    setIsActionLoading(true)
    try {
      const result = await api.settings.exportFull()
      if (result.success) {
        showNotification('Backup Exportado', `Arquivo salvo em:\n${result.path}`, 'success')
      } else if (!result.canceled) {
        showNotification('Erro', 'Erro ao exportar backup: ' + result.error, 'error')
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
      } else if (result.canceled) {
        // Usuário cancelou seleção
      } else {
        showNotification('Erro', 'Erro ao importar backup: ' + result.error, 'error')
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
        showNotification('Erro', 'Erro ao limpar banco de dados: ' + result.error, 'error')
      }
    } catch (error) {
      console.error(error)
      showNotification('Erro', 'Erro inesperado ao limpar banco de dados.', 'error')
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleCapitalSave = async () => {
    const value = parseFloat(capitalInput) || 0
    if (value < 0) return
    try {
      const ok = await savePreference('account_capital', value)
      if (ok) {
        setCapitalSaved(true)
        setTimeout(() => setCapitalSaved(false), 2000)
      }
    } catch (error) {
      console.error('Erro ao salvar capital:', error)
    }
  }

  const handleCapitalKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleCapitalSave()
    }
  }

  const handleDailyLimitSave = async () => {
    let v = parseFloat(dailyLimitInput)
    if (Number.isNaN(v) || v < 0) v = 0
    if (v > 100) v = 100
    try {
      const ok = await savePreference('daily_risk_limit_pct', v)
      if (ok) {
        setDailyLimitSaved(true)
        setTimeout(() => setDailyLimitSaved(false), 2000)
      }
    } catch (error) {
      console.error('Erro ao salvar limite diário:', error)
    }
  }

  const handleDailyLimitKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleDailyLimitSave()
    }
  }

  const handleApiKeySave = async () => {
    try {
      const trimmed = apiKeyInput.trim()
      const ok = await savePreference('gemini_api_key', trimmed)
      if (ok) {
        setApiKeySaved(true)
        setTimeout(() => setApiKeySaved(false), 2000)
      }
    } catch (error) {
      console.error('Erro ao salvar API Key:', error)
    }
  }

  const handleApiKeyKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleApiKeySave()
    }
  }

  const handleSelectBackupFolder = async () => {
    try {
      const result = await api.settings.selectBackupFolder()

      if (result.canceled) return

      if (result.noChange) {
        return
      }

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
      alert(`Pasta alterada com sucesso!\nBackups antigos: ${actionMsg}`)
    } catch (error) {
      console.error('Erro na migração:', error)
      alert('Erro durante a migração: ' + error.message)
    } finally {
      setIsActionLoading(false)
    }
  }

  const planLabel =
    profile?.plan === 'pro'
      ? 'Pro'
      : profile?.plan === 'free'
        ? 'Gratuito'
        : profile?.plan || 'Gratuito'

  return (
    <div className="settings-page-wrapper">
      <header className="app-header">
        <h1>Configurações</h1>
      </header>

      <div className="settings-content-centered">
        {loadError && (
          <div className="settings-load-error" role="alert">
            {loadError}
          </div>
        )}

        {isWeb && profile && (
          <section className="settings-section">
            <div className="settings-section-header">
              <User size={16} />
              <span>Conta</span>
            </div>

            <div className="settings-card settings-profile-card">
              <div className="settings-profile-row">
                <span className="settings-profile-label">E-mail</span>
                <span className="settings-profile-value">{profile.email || '—'}</span>
              </div>
              <div className="settings-profile-row">
                <span className="settings-profile-label">Plano</span>
                <span className="settings-profile-badge">{planLabel}</span>
              </div>
              {profile.full_name && (
                <div className="settings-profile-row">
                  <span className="settings-profile-label">Nome</span>
                  <span className="settings-profile-value">{profile.full_name}</span>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="settings-section">
          <div className="settings-section-header">
            <DollarSign size={16} />
            <span>Capital da Conta</span>
          </div>

          <div className="settings-card">
            <div className="backup-header-row">
              <div
                className="icon-badge-box"
                style={{ backgroundColor: 'var(--cor-primaria-bg)', color: 'var(--cor-primaria)' }}
              >
                <DollarSign size={24} />
              </div>
              <div className="backup-info-col">
                <div className="backup-title-row">
                  <h3>Capital Inicial</h3>
                  {settings.account_capital > 0 && (
                    <span
                      className="badge-protected"
                      style={{
                        backgroundColor: 'var(--cor-primaria-bg)',
                        color: 'var(--cor-primaria)',
                        borderColor: 'var(--cor-primaria-border)'
                      }}
                    >
                      Configurado
                    </span>
                  )}
                </div>
                <p className="backup-desc">
                  Informe o capital total da sua conta de trading. Este valor é usado para calcular
                  o<strong> drawdown percentual</strong>, <strong>risco por operação</strong> e
                  <strong> projeções de crescimento</strong>.
                </p>
              </div>
            </div>

            <div className="backup-config-row">
              <div className="input-group-folder">
                <label>
                  <DollarSign size={12} /> VALOR DO CAPITAL (R$)
                </label>
                <div className="folder-input-wrapper">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Ex: 5000.00"
                    value={capitalInput}
                    onChange={(e) => setCapitalInput(e.target.value)}
                    onKeyDown={handleCapitalKeyDown}
                    onBlur={handleCapitalSave}
                    disabled={!loaded}
                    style={{ fontFamily: 'inherit' }}
                  />
                  <button
                    className={`btn-secundario small ${capitalSaved ? 'capital-saved' : ''}`}
                    onClick={handleCapitalSave}
                    disabled={!loaded}
                    style={
                      capitalSaved
                        ? { borderColor: 'var(--cor-success)', color: 'var(--cor-success)' }
                        : {}
                    }
                  >
                    {capitalSaved ? '✓ Salvo' : 'Salvar'}
                  </button>
                </div>
              </div>
            </div>

            <div className="backup-config-row" style={{ marginTop: '16px' }}>
              <div className="input-group-folder">
                <label>
                  <Percent size={12} /> Limite diário de risco (% do capital)
                </label>
                <p className="backup-desc" style={{ margin: '0 0 8px' }}>
                  Soma dos riscos planejados (1R em R$) das operações com a{' '}
                  <strong>mesma data de entrada</strong>. Use 0 para desligar o alerta no formulário
                  de trade.
                </p>
                <div className="folder-input-wrapper">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    placeholder="Ex: 2 ou 0"
                    value={dailyLimitInput}
                    onChange={(e) => setDailyLimitInput(e.target.value)}
                    onKeyDown={handleDailyLimitKeyDown}
                    onBlur={handleDailyLimitSave}
                    disabled={!loaded}
                    style={{ fontFamily: 'inherit' }}
                  />
                  <button
                    className={`btn-secundario small ${dailyLimitSaved ? 'capital-saved' : ''}`}
                    onClick={handleDailyLimitSave}
                    disabled={!loaded}
                    style={
                      dailyLimitSaved
                        ? { borderColor: 'var(--cor-success)', color: 'var(--cor-success)' }
                        : {}
                    }
                  >
                    {dailyLimitSaved ? '✓ Salvo' : 'Salvar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {isWeb && (
          <section className="settings-section">
            <div className="settings-section-header">
              <Cloud size={16} />
              <span>Dados na nuvem</span>
            </div>

            <div className="settings-card settings-cloud-card">
              <p className="backup-desc">
                Seus trades e preferências são salvos automaticamente na sua conta. Backup local,
                importação e exportação de arquivos .zip estão disponíveis apenas no app desktop.
              </p>
            </div>
          </section>
        )}

        {isDesktop && (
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
                      O sistema verifica mudanças nos seus dados{' '}
                      <strong>ao iniciar o aplicativo</strong> e a cada{' '}
                      <strong>{settings.backup_interval_hours} horas</strong>. Um novo backup só é
                      criado se houver alterações desde o último.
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
                      <button className="btn-secundario small" onClick={handleSelectBackupFolder}>
                        Alterar Pasta
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="settings-section">
              <div className="manual-backup-grid">
                <div className="settings-card hover-card" onClick={handleExportBackup}>
                  <div className="manual-card-content">
                    <div className="icon-box-blue">
                      <Download size={24} />
                    </div>
                    <div className="manual-text">
                      <h3>Gerar Backup Manual</h3>
                      <p>Cria um arquivo .zip com todos os dados atuais.</p>
                    </div>
                  </div>
                </div>

                <div className="settings-card hover-card" onClick={handleImportBackup}>
                  <div className="manual-card-content">
                    <div className="icon-box-orange">
                      <RefreshCw size={24} />
                    </div>
                    <div className="manual-text">
                      <h3>Restaurar Backup</h3>
                      <p>Restaura dados de um arquivo .zip (sobrescreve tudo).</p>
                    </div>
                  </div>
                </div>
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
                  <button className="btn-danger" onClick={handleClearDatabase}>
                    Limpar Tudo
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="settings-section">
          <div className="settings-section-header">
            <span role="img" aria-label="brain">
              🧠
            </span>
            <span>Inteligência Artificial (ATLAS)</span>
          </div>

          <div className="settings-card">
            <div className="backup-header-row">
              <div
                className="icon-badge-box"
                style={{
                  backgroundColor: 'var(--cor-acao-tinta-10)',
                  color: 'var(--cor-acao-em-texto)'
                }}
              >
                <span role="img" aria-label="robot" style={{ fontSize: '24px' }}>
                  🤖
                </span>
              </div>
              <div className="backup-info-col">
                <div className="backup-title-row">
                  <h3>{isWeb ? 'Mentor ATLAS' : 'Gemini API Key'}</h3>
                  {isWeb ? (
                    <span
                      className="badge-protected settings-atlas-platform-badge"
                      style={{
                        backgroundColor: 'var(--cor-primaria-bg)',
                        color: 'var(--cor-primaria)',
                        borderColor: 'var(--cor-primaria-border)'
                      }}
                    >
                      Chave da plataforma
                    </span>
                  ) : (
                    settings.gemini_api_key && (
                      <span
                        className="badge-protected"
                        style={{
                          backgroundColor: 'rgba(34, 197, 94, 0.1)',
                          color: '#22c55e',
                          borderColor: 'rgba(34, 197, 94, 0.2)'
                        }}
                      >
                        Configurada
                      </span>
                    )
                  )}
                </div>
                <p className="backup-desc">
                  {isWeb ? (
                    <>
                      No app web, o ATLAS roda em servidores seguros do Diário do Trader — você{' '}
                      <strong>não precisa cadastrar uma chave do Google</strong>. Análise de
                      narrativa, revisão semanal e chat usam a infraestrutura da plataforma.
                    </>
                  ) : (
                    <>
                      Insira sua chave de API do Google Gemini. Esta chave fica salva apenas{' '}
                      <strong>localmente</strong> no seu computador e é necessária para que o mentor
                      ATLAS analise seus trades.
                    </>
                  )}
                </p>
              </div>
            </div>

            {isWeb ? (
              <div className="settings-atlas-platform-note">
                <p>
                  Sua chave pessoal do Gemini <strong>não é armazenada</strong> na versão web. Se o
                  ATLAS falhar, aguarde alguns minutos ou entre em contato com o suporte.
                </p>
              </div>
            ) : (
              <div className="backup-config-row">
                <div className="input-group-folder">
                  <label>CHAVE DA API (GEMINI)</label>
                  <div className="folder-input-wrapper">
                    <input
                      type="password"
                      placeholder="AIzaSy..."
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      onKeyDown={handleApiKeyKeyDown}
                      onBlur={handleApiKeySave}
                      disabled={!loaded}
                      style={{ fontFamily: 'monospace' }}
                    />
                    <button
                      className={`btn-secundario small ${apiKeySaved ? 'capital-saved' : ''}`}
                      onClick={handleApiKeySave}
                      disabled={!loaded}
                      style={
                        apiKeySaved
                          ? { borderColor: 'var(--cor-success)', color: 'var(--cor-success)' }
                          : {}
                      }
                    >
                      {apiKeySaved ? '✓ Salva' : 'Salvar'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {isDesktop && migrationModal.open && (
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
                className="btn-outline-primary"
                onClick={() => handleMigration('move')}
                disabled={isActionLoading}
              >
                Mover Backups
              </button>
              <button
                className="btn-danger"
                onClick={() => handleMigration('delete')}
                disabled={isActionLoading}
              >
                Excluir Antigos
              </button>
              <button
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

      {confirmModal.open && (
        <div className="settings-modal-overlay" onClick={closeConfirmModal}>
          <div
            className={`settings-modal ${confirmModal.type}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="settings-modal-header">
              {confirmModal.type === 'danger' && (
                <AlertTriangle size={24} className="modal-icon danger" />
              )}
              {confirmModal.type === 'warning' && (
                <AlertTriangle size={24} className="modal-icon warning" />
              )}
              {confirmModal.type === 'info' && (
                <ShieldCheck size={24} className="modal-icon info" />
              )}
              <h3>{confirmModal.title}</h3>
            </div>
            <div className="settings-modal-body">
              {confirmModal.message.split('\n').map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            <div className="settings-modal-actions">
              {confirmModal.showCancel && (
                <button
                  className="btn-modal-cancel"
                  onClick={closeConfirmModal}
                  disabled={isActionLoading}
                >
                  {confirmModal.cancelText}
                </button>
              )}
              <button
                className={`btn-modal-confirm ${confirmModal.type}`}
                onClick={confirmModal.onConfirm}
                disabled={isActionLoading}
                autoFocus
              >
                {isActionLoading ? 'Processando...' : confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {notifyModal.open && (
        <div
          className="settings-modal-overlay"
          onClick={() => setNotifyModal({ ...notifyModal, open: false })}
        >
          <div
            className={`settings-modal ${notifyModal.type}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="settings-modal-header">
              {notifyModal.type === 'success' && (
                <ShieldCheck size={24} className="modal-icon success" />
              )}
              {notifyModal.type === 'error' && (
                <AlertTriangle size={24} className="modal-icon error" />
              )}
              <h3>{notifyModal.title}</h3>
            </div>
            <div className="settings-modal-body">
              {notifyModal.message.split('\n').map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            <div className="settings-modal-actions">
              <button
                className={`btn-modal-confirm ${notifyModal.type}`}
                onClick={() => setNotifyModal({ ...notifyModal, open: false })}
                autoFocus
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SettingsPage
