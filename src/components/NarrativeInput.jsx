import { useMemo } from 'react'
import PropTypes from 'prop-types'
import {
  Sparkles,
  Loader2,
  Send,
  Lock,
  LineChart,
  Crosshair,
  MousePointerClick,
  HeartPulse
} from 'lucide-react'

import VoiceRecordButton from './VoiceRecordButton'

/**
 * Tópicos que o ATLAS extrai. Cada chip "acende" quando a narrativa
 * cobre o assunto, guiando o trader a contar uma história completa.
 */
const COVERAGE_TOPICS = [
  {
    id: 'mercado',
    label: 'Mercado',
    icon: LineChart,
    pattern:
      /mercado|tend[êe]ncia|lateral|range|contexto|abertura|preg[ãa]o|fluxo|canal|clim[áa]x|volatilidade/i
  },
  {
    id: 'setup',
    label: 'Setup',
    icon: Crosshair,
    pattern:
      /setup|h[12]|l[12]|wedge|pullback|rompimento|breakout|mme|m[ée]dia|suporte|resist[êe]ncia|barra|candle|sinal/i
  },
  {
    id: 'execucao',
    label: 'Execução',
    icon: MousePointerClick,
    pattern:
      /entrei|entrada|sa[íi]|stop|alvo|parcial|execu[çc]|comprei|vendi|posicion|gerenc|realizei/i
  },
  {
    id: 'emocao',
    label: 'Emoção',
    icon: HeartPulse,
    pattern:
      /ansios|medo|confian|calm|nervos|frustra|euf[oó]r|senti|emo[çc]|disciplin|paci[êe]ncia|impulsiv|tranquil/i
  }
]

function resolveDepth(length) {
  if (length < 10) return { level: 0, label: 'Comece a escrever…' }
  if (length < 80) return { level: 1, label: 'História curta' }
  if (length < 200) return { level: 2, label: 'Boa história' }
  return { level: 3, label: 'História rica' }
}

export default function NarrativeInput({
  narrative,
  setNarrative,
  onAnalyze,
  isAnalyzing,
  isEdit = false,
  atlasBlocked = false
}) {
  const handleAnalyze = () => {
    if (atlasBlocked || narrative.trim().length <= 10) return
    onAnalyze(narrative)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleAnalyze()
    }
  }

  const coverage = useMemo(
    () => COVERAGE_TOPICS.map((topic) => ({ ...topic, covered: topic.pattern.test(narrative) })),
    [narrative]
  )

  const coveredCount = coverage.filter((t) => t.covered).length
  const depth = resolveDepth(narrative.trim().length)

  return (
    <div className="narrative-panel">
      <div className="narrative-panel__hero">
        <div className="narrative-panel__badge" aria-hidden="true">
          <Sparkles size={20} strokeWidth={1.75} />
        </div>
        <div className="narrative-panel__hero-text">
          <h3 className="narrative-panel__title">
            {isEdit ? 'Completar com Mentor ATLAS' : 'Mentor ATLAS'}
          </h3>
          <p className="narrative-panel__subtitle">
            {isEdit
              ? 'Conte o que aconteceu e o ATLAS preenche os campos qualitativos.'
              : 'Escreva como num diário: mercado, setup, execução e como você se sentiu.'}
          </p>
        </div>
      </div>

      {isEdit && (
        <div className="narrative-panel__locked" role="status">
          <Lock size={12} aria-hidden="true" />
          <span>
            Números do trade (preço, qtd, hora, direção) <strong>não serão alterados</strong>.
          </span>
        </div>
      )}

      <div className="narrative-panel__coverage" aria-label="Tópicos cobertos pela narrativa">
        {coverage.map(({ id, label, icon: Icon, covered }) => (
          <span
            key={id}
            className={`narrative-panel__chip ${covered ? 'is-covered' : ''}`}
            title={covered ? `${label}: identificado na narrativa` : `Fale sobre ${label.toLowerCase()}`}
          >
            <Icon size={13} aria-hidden="true" />
            {label}
          </span>
        ))}
      </div>

      <div className="narrative-panel__textarea-wrap">
        <textarea
          className="narrative-panel__textarea"
          placeholder="Ex: Entrei comprado no WIN num setup H2 perto da MME 20. O mercado estava em forte tendência de alta. Execução foi perfeita, sem hesitação, mas fiquei ansioso perto do alvo e saí antes..."
          value={narrative}
          onChange={(e) => setNarrative(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isAnalyzing || atlasBlocked}
        />
      </div>

      <div className="narrative-panel__meter" role="status">
        <div className="narrative-panel__meter-track" aria-hidden="true">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`narrative-panel__meter-seg ${depth.level >= step ? 'is-filled' : ''}`}
            />
          ))}
        </div>
        <span className="narrative-panel__meter-label">
          {depth.label}
          {coveredCount > 0 && depth.level > 0 && (
            <> · {coveredCount}/4 tópicos</>
          )}
        </span>
      </div>

      <div className="narrative-panel__footer">
        <div className="narrative-panel__footer-left">
          <VoiceRecordButton
            atlasBlocked={atlasBlocked}
            disabled={isAnalyzing}
            label="Falar"
            onTranscript={(text) => {
              setNarrative((prev) => {
                const current = typeof prev === 'string' ? prev.trim() : ''
                if (!current) return text
                return `${current}\n\n${text}`
              })
            }}
          />
          <span className="narrative-panel__shortcut">
            <kbd>Ctrl</kbd> + <kbd>Enter</kbd> para analisar
          </span>
        </div>
        <button
          type="button"
          className="btn-primario"
          onClick={handleAnalyze}
          disabled={narrative.trim().length < 10 || isAnalyzing || atlasBlocked}
        >
          {isAnalyzing ? (
            <>
              <Loader2 size={16} className="spin" />
              <span>Analisando...</span>
            </>
          ) : (
            <>
              <Send size={16} />
              <span>Pedir Análise ATLAS</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

NarrativeInput.propTypes = {
  narrative: PropTypes.string.isRequired,
  setNarrative: PropTypes.func.isRequired,
  onAnalyze: PropTypes.func.isRequired,
  isAnalyzing: PropTypes.bool.isRequired,
  isEdit: PropTypes.bool,
  atlasBlocked: PropTypes.bool
}
