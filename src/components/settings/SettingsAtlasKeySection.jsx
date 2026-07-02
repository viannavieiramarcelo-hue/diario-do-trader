import { useState } from 'react'
import PropTypes from 'prop-types'
import {
  ArrowUpRight,
  Brain,
  Info,
  KeyRound,
  Lock,
  MessageSquare,
  Sparkles,
  Trash2,
  Zap
} from 'lucide-react'

import {
  ATLAS_BYOK_DAILY_REQUEST_LIMIT,
  ATLAS_BYOK_QUOTA_HINT,
  ATLAS_GEMINI_MODEL,
  GOOGLE_AI_STUDIO_API_KEYS_URL
} from '@shared/atlasAccess.js'
import { useToast } from '../Toast'
import './SettingsAtlasKeySection.css'

const ATLAS_CAPABILITIES = [
  {
    icon: MessageSquare,
    label: 'Chat contextual',
    hint: 'Perguntas sobre seu dia e processo'
  },
  {
    icon: Brain,
    label: 'Memória de setups',
    hint: 'Aprende seu vocabulário de price action'
  },
  {
    icon: Zap,
    label: 'Revisão de trades',
    hint: 'Análise alinhada à metodologia Al Brooks'
  }
]

function resolveAtlasStatus(loaded, hasKey) {
  if (!loaded) return { label: 'Verificando…', tone: 'neutral' }
  if (hasKey) return { label: 'Mentor ativo', tone: 'on' }
  return { label: 'Aguardando chave', tone: 'off' }
}

export default function SettingsAtlasKeySection({
  loaded,
  hasGeminiApiKey,
  onSaveGeminiApiKey,
  onClearGeminiApiKey
}) {
  const toast = useToast()
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [isEditingKey, setIsEditingKey] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isClearing, setIsClearing] = useState(false)

  const isBusy = !loaded || isSaving || isClearing
  const status = resolveAtlasStatus(loaded, hasGeminiApiKey)
  const showKeyForm = !hasGeminiApiKey || isEditingKey

  const handleSave = async () => {
    const trimmed = apiKeyInput.trim()
    if (!trimmed) {
      toast.error('Informe a API Key do Gemini.')
      return
    }

    setIsSaving(true)
    try {
      const ok = await onSaveGeminiApiKey(trimmed)
      if (ok) {
        setApiKeyInput('')
        setIsEditingKey(false)
        toast.success('Chave Gemini salva. O ATLAS está pronto para usar.')
      } else {
        toast.error('Não foi possível salvar a chave Gemini.')
      }
    } catch (error) {
      toast.error(error?.message || 'Erro ao salvar chave Gemini.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleClear = async () => {
    setIsClearing(true)
    try {
      const ok = await onClearGeminiApiKey()
      if (ok) {
        setApiKeyInput('')
        setIsEditingKey(false)
        toast.success(
          'Chave Gemini removida. O ATLAS ficará indisponível até configurar outra chave.'
        )
      } else {
        toast.error('Não foi possível remover a chave Gemini.')
      }
    } catch (error) {
      toast.error(error?.message || 'Erro ao remover chave Gemini.')
    } finally {
      setIsClearing(false)
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && apiKeyInput.trim() && !isBusy) {
      event.preventDefault()
      void handleSave()
    }
  }

  return (
    <section className="settings-section atlas-panel">
      <div className="atlas-panel__card">
        <header className="atlas-panel__hero">
          <div className="atlas-panel__badge" aria-hidden="true">
            <Sparkles size={22} strokeWidth={1.75} />
          </div>

          <div className="atlas-panel__hero-text">
            <div className="atlas-panel__title-row">
              <h2 className="atlas-panel__title">ATLAS</h2>
              <span className="atlas-panel__model">{ATLAS_GEMINI_MODEL}</span>
            </div>
            <p className="atlas-panel__subtitle">
              Mentor de price action movido pela sua chave Gemini (BYOK).
            </p>
          </div>

          <span className={`atlas-panel__status atlas-panel__status--${status.tone}`} role="status">
            <span className="atlas-panel__status-dot" aria-hidden="true" />
            {status.label}
          </span>
        </header>

        <ul className="atlas-panel__capabilities" aria-label="Capacidades do ATLAS">
          {ATLAS_CAPABILITIES.map(({ icon: Icon, label, hint }) => (
            <li key={label} className="atlas-panel__capability">
              <span className="atlas-panel__capability-icon" aria-hidden="true">
                <Icon size={15} strokeWidth={1.75} />
              </span>
              <div>
                <strong>{label}</strong>
                <span>{hint}</span>
              </div>
            </li>
          ))}
        </ul>

        <div className="atlas-panel__body">
          <div className="atlas-panel__guide">
            <h3 className="atlas-panel__section-title">Como conectar</h3>

            <ol className="atlas-panel__steps">
              <li className="atlas-panel__step">
                <span className="atlas-panel__step-num">1</span>
                <div className="atlas-panel__step-body">
                  <span className="atlas-panel__step-title">Crie sua chave gratuita</span>
                  <a
                    className="atlas-panel__link"
                    href={GOOGLE_AI_STUDIO_API_KEYS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir Google AI Studio
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              </li>

              <li className="atlas-panel__step">
                <span className="atlas-panel__step-num">2</span>
                <div className="atlas-panel__step-body">
                  <span className="atlas-panel__step-title">Cole e salve a chave</span>
                  <span className="atlas-panel__step-hint">
                    Formato <code>AIza…</code> — criptografada no servidor
                  </span>
                </div>
              </li>

              <li className="atlas-panel__step">
                <span className="atlas-panel__step-num">3</span>
                <div className="atlas-panel__step-body">
                  <span className="atlas-panel__step-title">Abra o chat do ATLAS</span>
                  <span className="atlas-panel__step-hint">
                    Disponível no diário e nas estatísticas
                  </span>
                </div>
              </li>
            </ol>

            <div className="atlas-panel__quota">
              <div className="atlas-panel__quota-head">
                <Info size={14} aria-hidden="true" />
                <span>Cota diária (tier gratuito)</span>
              </div>
              <div className="atlas-panel__quota-bar" aria-hidden="true">
                <span className="atlas-panel__quota-fill" />
              </div>
              <p className="atlas-panel__quota-text">{ATLAS_BYOK_QUOTA_HINT}</p>
              <span className="atlas-panel__quota-limit">
                ~{ATLAS_BYOK_DAILY_REQUEST_LIMIT} requisições/dia
              </span>
            </div>
          </div>

          <div className="atlas-panel__key">
            <h3 className="atlas-panel__section-title">Conexão Gemini</h3>

            <div className="atlas-panel__key-inner">
              {showKeyForm ? (
                <div className="atlas-panel__field">
                  <label className="atlas-panel__label" htmlFor="gemini-api-key-input">
                    <KeyRound size={14} />
                    {hasGeminiApiKey ? 'Nova API Key do Gemini' : 'API Key do Gemini'}
                  </label>

                  <input
                    id="gemini-api-key-input"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    className="atlas-panel__input"
                    placeholder="AIza..."
                    value={apiKeyInput}
                    onChange={(event) => setApiKeyInput(event.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isBusy}
                  />

                  <div className="atlas-panel__actions">
                    <button
                      type="button"
                      className="atlas-panel__save"
                      onClick={() => void handleSave()}
                      disabled={isBusy || !apiKeyInput.trim()}
                    >
                      <Sparkles size={15} />
                      {isSaving
                        ? 'Salvando…'
                        : hasGeminiApiKey
                          ? 'Atualizar chave'
                          : 'Salvar chave'}
                    </button>

                    {hasGeminiApiKey && (
                      <button
                        type="button"
                        className="atlas-panel__ghost-btn"
                        onClick={() => {
                          setApiKeyInput('')
                          setIsEditingKey(false)
                        }}
                        disabled={isBusy}
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="atlas-panel__connected">
                  <div className="atlas-panel__connected-head">
                    <Lock size={20} aria-hidden="true" />
                    <div>
                      <strong>Chave configurada</strong>
                      <span>Armazenada com segurança — não exibida novamente</span>
                    </div>
                  </div>

                  <div className="atlas-panel__masked" aria-hidden="true">
                    AIza••••••••••••••••••••
                  </div>

                  <ul className="atlas-panel__security-list" aria-label="Garantias de segurança">
                    <li>Criptografada no servidor</li>
                    <li>Nunca reexibida neste dispositivo</li>
                    <li>Consumo e cota da sua conta Google</li>
                  </ul>

                  <div className="atlas-panel__connected-actions">
                    <button
                      type="button"
                      className="atlas-panel__ghost-btn"
                      onClick={() => setIsEditingKey(true)}
                      disabled={isBusy}
                    >
                      <KeyRound size={14} />
                      Trocar chave
                    </button>
                    <button
                      type="button"
                      className="atlas-panel__remove"
                      onClick={() => void handleClear()}
                      disabled={isBusy}
                    >
                      <Trash2 size={14} />
                      {isClearing ? 'Removendo…' : 'Remover'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <p className="atlas-panel__privacy">
              BYOK — Bring Your Own Key. O consumo e a cota são da sua conta Google; o app não
              subsidia chamadas de IA.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

SettingsAtlasKeySection.propTypes = {
  loaded: PropTypes.bool.isRequired,
  hasGeminiApiKey: PropTypes.bool.isRequired,
  onSaveGeminiApiKey: PropTypes.func.isRequired,
  onClearGeminiApiKey: PropTypes.func.isRequired
}
