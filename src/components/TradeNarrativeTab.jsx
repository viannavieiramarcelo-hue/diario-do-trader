import PropTypes from 'prop-types'
import { Activity, Lightbulb, Target } from 'lucide-react'
import { parseMarkdown } from '../utils'
import AtlasTradeReviewPanel from './AtlasTradeReviewPanel'
import './TradeNarrativeTab.css'

const NARRATIVE_SECTIONS = [
  {
    key: 'contexto',
    field: 'contexto',
    tone: 'context',
    label: 'Contexto & Gatilho',
    hint: 'Cenário macro e motivo da entrada',
    emptyHint: 'Conte o que o mercado mostrava antes do clique — tendência, região, gatilho.',
    Icon: Target
  },
  {
    key: 'execucao',
    field: 'execucao',
    tone: 'execution',
    label: 'Execução & Sentimento',
    hint: 'Como a operação se desenrolou',
    emptyHint: 'Descreva como entrou, gerenciou e saiu — parciais, stop, improviso.',
    Icon: Activity
  },
  {
    key: 'aprendizado',
    field: 'aprendizado',
    tone: 'lesson',
    label: 'Lição Aprendida',
    hint: 'O que ficou para o próximo pregão',
    emptyHint: 'O que você leva para o próximo pregão? Uma regra, um alerta, um ajuste de setup.',
    Icon: Lightbulb
  }
]

function isFieldEmpty(value) {
  return !value || !String(value).trim()
}

function countFilledSections(trade) {
  return NARRATIVE_SECTIONS.reduce(
    (count, section) => (isFieldEmpty(trade[section.field]) ? count : count + 1),
    0
  )
}

function NarrativeCard({ section, trade }) {
  const value = trade[section.field]
  const empty = isFieldEmpty(value)
  const Icon = section.Icon

  return (
    <article
      className={`narr-card narr-card--${section.tone} ${empty ? 'is-empty' : ''}`}
      data-narrative-section={section.key}
    >
      <div className="narr-card__head">
        <div className="narr-card__title-row">
          <span className="narr-card__icon" aria-hidden>
            <Icon />
          </span>
          <div className="narr-card__titles">
            <span className="narr-card__label">{section.label}</span>
            <span className="narr-card__hint">{section.hint}</span>
          </div>
        </div>
      </div>

      <div className={`narr-card__body ${empty ? 'narr-card__body--empty' : ''}`}>
        {empty ? (
          <p className="narr-card__empty">{section.emptyHint}</p>
        ) : (
          <div
            className="narr-card__content markdown-content"
            dangerouslySetInnerHTML={{ __html: parseMarkdown(value) }}
          />
        )}
      </div>
    </article>
  )
}

NarrativeCard.propTypes = {
  section: PropTypes.shape({
    key: PropTypes.string.isRequired,
    field: PropTypes.string.isRequired,
    tone: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    hint: PropTypes.string.isRequired,
    emptyHint: PropTypes.string.isRequired,
    Icon: PropTypes.elementType.isRequired
  }).isRequired,
  trade: PropTypes.object.isRequired
}

export default function TradeNarrativeTab({ trade, metrics, onEdit }) {
  const showBanner = countFilledSections(trade) === 0

  const handleEdit = () => {
    if (typeof onEdit === 'function') onEdit(trade)
  }

  return (
    <div
      id="trade-panel-narrativa"
      role="tabpanel"
      aria-labelledby="trade-tab-narrativa"
      className="narr-view"
    >
      {showBanner ? (
        <div className="narr-banner" role="status">
          <p className="narr-banner__text">
            Trade importado ou incompleto — a parte mais importante é o <strong>porquê</strong> da
            operação.
          </p>
          <button type="button" className="narr-banner__cta" onClick={handleEdit}>
            Completar diário
          </button>
        </div>
      ) : null}

      <AtlasTradeReviewPanel trade={trade} metrics={metrics} />

      {NARRATIVE_SECTIONS.map((section) => (
        <NarrativeCard key={section.key} section={section} trade={trade} />
      ))}
    </div>
  )
}

TradeNarrativeTab.propTypes = {
  trade: PropTypes.shape({
    contexto: PropTypes.string,
    execucao: PropTypes.string,
    aprendizado: PropTypes.string
  }).isRequired,
  metrics: PropTypes.object,
  onEdit: PropTypes.func.isRequired
}
