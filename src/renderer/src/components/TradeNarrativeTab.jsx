import PropTypes from 'prop-types'
import { parseMarkdown } from '../utils'

import * as Icons from './Icons'

/**
 * TradeNarrativeTab - Aba de Narrativa do Trade Detail
 *
 * Exibe o contexto, execução e lições aprendidas do trade
 *
 * @component
 */
function TradeNarrativeTab({ trade }) {
  return (
    <div className="journal-scroll-area">
      <section>
        <div className="journal-section-title" style={{ color: 'var(--cor-acao-em-texto)' }}>
          <Icons.Target /> <span>O Cenário (Contexto)</span>
        </div>
        <div
          className="journal-text markdown-content"
          dangerouslySetInnerHTML={{
            __html: parseMarkdown(trade.contexto || 'Sem contexto registrado.')
          }}
        />
      </section>

      <section>
        <div className="journal-section-title" style={{ color: 'var(--cor-acao-em-texto)' }}>
          <Icons.Activity /> <span>A Ação (Execução)</span>
        </div>
        <div
          className="journal-text indented markdown-content"
          dangerouslySetInnerHTML={{
            __html: parseMarkdown(trade.execucao || 'Sem detalhes de execução.')
          }}
        />
      </section>

      <section className="learning-box">
        <div className="journal-section-title" style={{ color: '#f59e0b' }}>
          <span>Lição do Dia</span>
        </div>
        <div
          className="journal-text markdown-content"
          style={{ fontStyle: 'italic', color: '#f4f4f5' }}
          dangerouslySetInnerHTML={{
            __html: '"' + parseMarkdown(trade.aprendizado || 'Nenhuma lição registrada.') + '"'
          }}
        />
      </section>
    </div>
  )
}

TradeNarrativeTab.propTypes = {
  trade: PropTypes.shape({
    contexto: PropTypes.string,
    execucao: PropTypes.string,
    aprendizado: PropTypes.string
  }).isRequired
}

export default TradeNarrativeTab
