import { useEffect, useState } from 'react'
import { DollarSign, Percent, User } from 'lucide-react'

import SettingsWebDataSection from '../components/settings/SettingsWebDataSection'
import SettingsDataRetentionSection from '../components/settings/SettingsDataRetentionSection'
import { useSettingsPage } from '../hooks/useSettingsPage'
import './SettingsPage.css'

function SettingsPage() {
  const { settings, profile, loaded, loadError, savePreference } = useSettingsPage()

  const [capitalInput, setCapitalInput] = useState('')
  const [capitalSaved, setCapitalSaved] = useState(false)
  const [dailyLimitInput, setDailyLimitInput] = useState('')
  const [dailyLimitSaved, setDailyLimitSaved] = useState(false)

  useEffect(() => {
    if (!loaded) return

    const capital = settings.account_capital || 0
    setCapitalInput(capital > 0 ? capital.toString() : '')

    const dlim = settings.daily_risk_limit_pct
    setDailyLimitInput(dlim != null && dlim > 0 ? String(dlim) : '')
  }, [loaded, settings])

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

        {profile && (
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

        <SettingsWebDataSection loaded={loaded} />

        <SettingsDataRetentionSection loaded={loaded} />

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
                  <h3>Mentor ATLAS</h3>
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
                </div>
                <p className="backup-desc">
                  O ATLAS roda em servidores seguros do Diário do Trader — você{' '}
                  <strong>não precisa cadastrar uma chave do Google</strong>. Análise de narrativa,
                  revisão semanal e chat usam a infraestrutura da plataforma.
                </p>
              </div>
            </div>

            <div className="settings-atlas-platform-note">
              <p>
                Sua chave pessoal do Gemini <strong>não é armazenada</strong> nesta versão. Se o
                ATLAS falhar, aguarde alguns minutos ou entre em contato com o suporte.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default SettingsPage
