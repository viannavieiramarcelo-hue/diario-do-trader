import PropTypes from 'prop-types'
import { parseMarkdown } from '../utils'
import { Activity, Target } from 'lucide-react'

function isFieldEmpty(value) {
  return !value || !String(value).trim()
}

function NarrativeSection({ title, icon: Icon, value, emptyHint, indented = false }) {
  const empty = isFieldEmpty(value)

  return (
    <section>
      <div className="journal-section-title" style={{ color: 'var(--cor-acao-em-texto)' }}>
        {Icon ? <Icon /> : null} <span>{title}</span>
      </div>
      {empty ? (
        <div className="narrative-empty-block">
          <p className="narrative-empty-hint">{emptyHint}</p>
        </div>
      ) : (
        <div
          className={`journal-text markdown-content ${indented ? 'indented' : ''}`}
          dangerouslySetInnerHTML={{ __html: parseMarkdown(value) }}
        />
      )}
    </section>
  )
}

function TradeNarrativeTab({ trade, onEdit }) {
  const showBanner =
    isFieldEmpty(trade.contexto) &&
    isFieldEmpty(trade.execucao) &&
    isFieldEmpty(trade.aprendizado)

  const handleEdit = () => {
    if (typeof onEdit === 'function') onEdit(trade)
  }

  const aprendizadoFilled = !isFieldEmpty(trade.aprendizado)
  const aprendizadoHtml = aprendizadoFilled
    ? parseMarkdown(trade.aprendizado)
    : null

  return (
    <div
      id="trade-panel-narrativa"
      role="tabpanel"
      aria-labelledby="trade-tab-narrativa"
      className="journal-scroll-area"
    >
      {showBanner ? (
        <div className="narrative-empty-block narrative-complete-banner" role="status">
          <p className="narrative-empty-hint">
            Trade importado ou incompleto — a parte mais importante é o{' '}
            <strong>porquê</strong> da operação.
          </p>
          <button type="button" className="narrative-complete-cta" onClick={handleEdit}>
            Completar diário
          </button>
        </div>
      ) : null}

      <NarrativeSection
        title="O Cenário (Contexto)"
        icon={Target}
        value={trade.contexto}
        emptyHint="Conte o que o mercado mostrava antes do clique — tendência, região, gatilho."
      />

      <NarrativeSection
        title="A Ação (Execução)"
        icon={Activity}
        value={trade.execucao}
        emptyHint="Descreva como entrou, gerenciou e saiu — parciais, stop, improviso."
        indented
      />

      <section className="learning-box">
        <div className="journal-section-title" style={{ color: '#f59e0b' }}>
          <span>Lição do Dia</span>
        </div>
        {aprendizadoFilled ? (
          <div
            className="journal-text markdown-content"
            style={{ fontStyle: 'italic', color: '#f4f4f5' }}
            dangerouslySetInnerHTML={{ __html: `"${aprendizadoHtml}"` }}
          />
        ) : (
          <div className="narrative-empty-block">
            <p className="narrative-empty-hint">
              O que você leva para o próximo pregão? Uma regra, um alerta, um ajuste de setup.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

TradeNarrativeTab.propTypes = {
  trade: PropTypes.shape({
    contexto: PropTypes.string,
    execucao: PropTypes.string,
    aprendizado: PropTypes.string
  }).isRequired,
  onEdit: PropTypes.func.isRequired
}

export default TradeNarrativeTab
