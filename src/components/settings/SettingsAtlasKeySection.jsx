import { useState } from 'react'
import PropTypes from 'prop-types'
import { ExternalLink, KeyRound, Trash2 } from 'lucide-react'

import { ATLAS_BYOK_QUOTA_HINT, GOOGLE_AI_STUDIO_API_KEYS_URL } from '@shared/atlasAccess.js'
import { useToast } from '../Toast'

export default function SettingsAtlasKeySection({
  loaded,
  hasGeminiApiKey,
  onSaveGeminiApiKey,
  onClearGeminiApiKey
}) {
  const toast = useToast()
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isClearing, setIsClearing] = useState(false)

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

  return (
    <section className="settings-section">
      <div className="settings-section-header">
        <KeyRound size={16} />
        <span>ATLAS — chave Gemini (obrigatória)</span>
      </div>

      <div className="settings-card">
        <p className="settings-desc">
          O mentor ATLAS usa <strong>sua</strong> API Key do Google AI Studio (BYOK). A chave fica
          criptografada no servidor e nunca é exibida novamente neste dispositivo. O consumo de cota
          é da sua conta Google — o app não subsidia chamadas de IA.
        </p>

        <p className="settings-desc settings-atlas-key-quota-hint">{ATLAS_BYOK_QUOTA_HINT}</p>

        <p className="settings-desc">
          <a
            className="settings-atlas-key-external-link"
            href={GOOGLE_AI_STUDIO_API_KEYS_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={14} />
            Criar chave no Google AI Studio
          </a>
        </p>

        <div className="settings-profile-row">
          <span className="settings-profile-label">Status</span>
          <span className="settings-profile-badge">
            {!loaded ? '…' : hasGeminiApiKey ? 'Chave configurada' : 'Não configurada'}
          </span>
        </div>

        <label className="settings-atlas-key-label" htmlFor="gemini-api-key-input">
          API Key do Gemini
        </label>
        <input
          id="gemini-api-key-input"
          type="password"
          autoComplete="off"
          spellCheck={false}
          className="settings-input settings-atlas-key-input"
          placeholder="AIza..."
          value={apiKeyInput}
          onChange={(event) => setApiKeyInput(event.target.value)}
          disabled={!loaded || isSaving || isClearing}
        />

        <div className="settings-atlas-key-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => void handleSave()}
            disabled={!loaded || isSaving || isClearing}
          >
            {isSaving ? 'Salvando…' : 'Salvar chave'}
          </button>

          {hasGeminiApiKey && (
            <button
              type="button"
              className="btn-secondary settings-atlas-key-remove"
              onClick={() => void handleClear()}
              disabled={!loaded || isSaving || isClearing}
            >
              <Trash2 size={14} />
              {isClearing ? 'Removendo…' : 'Remover chave'}
            </button>
          )}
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
