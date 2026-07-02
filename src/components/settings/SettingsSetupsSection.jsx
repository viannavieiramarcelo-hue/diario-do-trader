import { useState } from 'react'
import PropTypes from 'prop-types'
import { Info, Plus, Tags, X } from 'lucide-react'

import { useToast } from '../Toast'
import './SettingsSetupsSection.css'

const MAX_PRESETS = 40
const MAX_LABEL_LENGTH = 40

const QUICK_SUGGESTIONS = ['H2', 'L2', 'Wedge', 'MTR', 'Final Flag', 'Breakout', 'Climax']

function normalize(list) {
  return Array.isArray(list) ? list.filter((item) => typeof item === 'string') : []
}

function resolveVocabStatus(loaded, count) {
  if (!loaded) return { label: 'Carregando…', tone: 'neutral' }

  if (count === 0) {
    return { label: 'Vocabulário vazio', tone: 'off' }
  }

  if (count >= MAX_PRESETS) {
    return { label: `${count} setups · limite`, tone: 'warn' }
  }

  return { label: `${count} setup${count === 1 ? '' : 's'}`, tone: 'on' }
}

export default function SettingsSetupsSection({ settings, loaded, savePreference }) {
  const toast = useToast()
  const [draft, setDraft] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const presets = normalize(settings.trade_setup_presets)
  const status = resolveVocabStatus(loaded, presets.length)
  const isBusy = !loaded || isSaving
  const remaining = MAX_PRESETS - presets.length

  const persist = async (next) => {
    setIsSaving(true)
    try {
      const ok = await savePreference('trade_setup_presets', next)
      if (ok) {
        toast.success('Setups atualizados.')
      } else {
        toast.error('Não foi possível salvar seus setups.')
      }
    } catch (error) {
      toast.error(error?.message || 'Erro ao salvar seus setups.')
    } finally {
      setIsSaving(false)
    }
  }

  const addPreset = (raw) => {
    const value = String(raw ?? draft)
      .trim()
      .slice(0, MAX_LABEL_LENGTH)
    if (!value) return false

    const exists = presets.some((item) => item.toLowerCase() === value.toLowerCase())
    if (exists) {
      if (!raw) setDraft('')
      return false
    }

    if (presets.length >= MAX_PRESETS) {
      toast.error(`Limite de ${MAX_PRESETS} setups atingido.`)
      return false
    }

    if (!raw) setDraft('')
    void persist([...presets, value])
    return true
  }

  const removePreset = (target) => {
    void persist(presets.filter((item) => item !== target))
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      addPreset()
    }
  }

  const availableSuggestions = QUICK_SUGGESTIONS.filter(
    (suggestion) => !presets.some((item) => item.toLowerCase() === suggestion.toLowerCase())
  )

  return (
    <section className="settings-section setups-panel">
      <div className="setups-panel__card">
        <header className="setups-panel__hero">
          <div className="setups-panel__badge" aria-hidden="true">
            <Tags size={22} strokeWidth={1.75} />
          </div>

          <div className="setups-panel__hero-text">
            <h2 className="setups-panel__title">Setups &amp; Tags</h2>
            <p className="setups-panel__subtitle">
              Vocabulário de price action para padronizar o diário e as estatísticas.
            </p>
          </div>

          <span
            className={`setups-panel__status setups-panel__status--${status.tone}`}
            role="status"
          >
            <span className="setups-panel__status-dot" aria-hidden="true" />
            {status.label}
          </span>
        </header>

        <p className="setups-panel__lead">
          Cada setup vira uma <strong>sugestão no autocomplete</strong> ao registrar um trade —
          mesmo antes de você usá-lo pela primeira vez. Isso mantém o diário consistente e melhora a
          leitura por setup nas estatísticas e no ATLAS.
        </p>

        <div className="setups-panel__tags-area">
          {presets.length > 0 ? (
            <ul className="setups-panel__taglist" aria-label="Setups definidos">
              {presets.map((tag) => (
                <li key={tag} className="setups-panel__tag">
                  <span>{tag}</span>
                  <button
                    type="button"
                    className="setups-panel__tag-remove"
                    aria-label={`Remover ${tag}`}
                    onClick={() => removePreset(tag)}
                    disabled={isBusy}
                  >
                    <X size={13} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="setups-panel__empty">
              <Tags size={28} strokeWidth={1.5} aria-hidden="true" />
              <p>Nenhum setup definido ainda.</p>
              <span>Use o campo abaixo ou escolha uma sugestão rápida.</span>
            </div>
          )}
        </div>

        <div className="setups-panel__add">
          <label className="setups-panel__add-label" htmlFor="setup-preset-input">
            Adicionar setup
          </label>

          <div className="setups-panel__add-row">
            <input
              id="setup-preset-input"
              type="text"
              className="setups-panel__input"
              value={draft}
              maxLength={MAX_LABEL_LENGTH}
              placeholder="Ex.: H2, Wedge, MTR…"
              disabled={isBusy || remaining === 0}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              type="button"
              className="setups-panel__add-btn"
              onClick={() => addPreset()}
              disabled={isBusy || remaining === 0 || !draft.trim()}
            >
              <Plus size={16} />
              Adicionar
            </button>
          </div>

          <span className="setups-panel__counter">
            {remaining > 0
              ? `${remaining} restante${remaining === 1 ? '' : 's'}`
              : 'Limite atingido'}
          </span>
        </div>

        {availableSuggestions.length > 0 && (
          <div className="setups-panel__suggestions">
            <span className="setups-panel__suggestions-label">Sugestões rápidas</span>
            <div className="setups-panel__suggestions-list">
              {availableSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="setups-panel__suggestion"
                  onClick={() => addPreset(suggestion)}
                  disabled={isBusy || remaining === 0}
                >
                  <Plus size={12} aria-hidden="true" />
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="setups-panel__footnote">
          <Info size={14} aria-hidden="true" />
          <span>
            Setups usados nos trades também aparecem no autocomplete, ordenados por frequência. A
            lista aqui garante que seu vocabulário Al Brooks exista desde o primeiro registro.
          </span>
        </p>
      </div>
    </section>
  )
}

SettingsSetupsSection.propTypes = {
  settings: PropTypes.object.isRequired,
  loaded: PropTypes.bool.isRequired,
  savePreference: PropTypes.func.isRequired
}
