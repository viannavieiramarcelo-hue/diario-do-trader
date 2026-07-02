import { useState } from 'react'

import { Shield, Sparkles, Tags, UserCog } from 'lucide-react'

import SubscriptionPaywall from '../components/subscription/SubscriptionPaywall'

import SettingsOperacaoSection from '../components/settings/SettingsOperacaoSection'

import SettingsSetupsSection from '../components/settings/SettingsSetupsSection'

import SettingsContaSection from '../components/settings/SettingsContaSection'

import SettingsAtlasKeySection from '../components/settings/SettingsAtlasKeySection'

import { useSettingsPage } from '../hooks/useSettingsPage'

import { useSubscription } from '../hooks/useSubscription'

import './SettingsPage.css'

const SETTINGS_TABS = [
  { id: 'operacao', label: 'Operação', shortLabel: 'Op.', icon: Shield },
  { id: 'setups', label: 'Setups & Tags', shortLabel: 'Setups', icon: Tags },
  { id: 'atlas', label: 'ATLAS', shortLabel: 'ATLAS', icon: Sparkles },
  { id: 'conta', label: 'Conta', shortLabel: 'Conta', icon: UserCog }
]

function SettingsPage() {
  const { hasAppAccess, isExpired } = useSubscription()

  const [activeTab, setActiveTab] = useState('operacao')

  const {
    settings,
    profile,
    loaded,
    loadError,
    savePreference,
    saveGeminiApiKey,
    clearGeminiApiKey
  } = useSettingsPage()

  return (
    <div className="settings-page-wrapper">
      <header className="app-header">
        <h1>Configurações</h1>
      </header>

      <div className="settings-content-centered">
        {isExpired && <SubscriptionPaywall emphasized />}

        {loadError && hasAppAccess && (
          <div className="settings-load-error" role="alert">
            {loadError}
          </div>
        )}

        {!hasAppAccess && <SettingsContaSection profile={profile} loaded={loaded} minimal />}

        {hasAppAccess && (
          <>
            <nav className="settings-tabs" role="tablist" aria-label="Configurações">
              {SETTINGS_TABS.map(({ id, label, shortLabel, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  aria-label={label}
                  className={`settings-tab ${activeTab === id ? 'is-active' : ''} ${
                    id === 'atlas' ? 'settings-tab--atlas' : ''
                  }`}
                  onClick={() => setActiveTab(id)}
                >
                  <Icon size={16} aria-hidden />
                  <span className="settings-tab__label">{label}</span>
                  <span className="settings-tab__label settings-tab__label--short">{shortLabel}</span>
                </button>
              ))}
            </nav>

            <div className="settings-panel" role="tabpanel">
              {activeTab === 'operacao' && (
                <SettingsOperacaoSection
                  settings={settings}
                  loaded={loaded}
                  savePreference={savePreference}
                />
              )}

              {activeTab === 'setups' && (
                <SettingsSetupsSection
                  settings={settings}
                  loaded={loaded}
                  savePreference={savePreference}
                />
              )}

              {activeTab === 'atlas' && (
                <SettingsAtlasKeySection
                  loaded={loaded}
                  hasGeminiApiKey={Boolean(settings.has_gemini_api_key)}
                  onSaveGeminiApiKey={saveGeminiApiKey}
                  onClearGeminiApiKey={clearGeminiApiKey}
                />
              )}

              {activeTab === 'conta' && <SettingsContaSection profile={profile} loaded={loaded} />}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default SettingsPage
