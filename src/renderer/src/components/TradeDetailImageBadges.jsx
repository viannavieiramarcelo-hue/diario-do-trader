import PropTypes from 'prop-types'
import { OP_BUY } from '../utils'

function seguiuPlanoLabel(value) {
  if (value === 1 || value === true) return 'Seguiu o plano'
  if (value === 0 || value === false) return 'Fora do plano'
  return null
}

function buildBehaviorChips(trade) {
  return [
    trade.contexto_mercado ? { key: 'ctx', label: trade.contexto_mercado } : null,
    trade.estado_emocional ? { key: 'emo', label: trade.estado_emocional } : null,
    trade.nota_execucao != null && trade.nota_execucao !== ''
      ? { key: 'nota', label: `Exec. ${trade.nota_execucao}/5` }
      : null,
    seguiuPlanoLabel(trade.seguiu_plano)
      ? { key: 'plano', label: seguiuPlanoLabel(trade.seguiu_plano) }
      : null
  ].filter(Boolean)
}

export default function TradeDetailImageBadges({ trade, onEdit }) {
  if (!trade) return null

  const setupTrimmed = trade.setup?.trim()
  const behaviorChips = buildBehaviorChips(trade)
  const hasTop =
    trade.tipo_ativo || trade.tempo_grafico || behaviorChips.length > 0

  return (
    <div className="detail-chips" aria-label="Detalhes do trade">
      {hasTop ? (
        <div className="detail-chips__corner detail-chips__corner--top">
          <div className="detail-chips__group">
            {trade.tipo_ativo ? (
              <span className="detail-chip detail-chip--meta">{trade.tipo_ativo}</span>
            ) : null}
            {trade.tempo_grafico ? (
              <span className="detail-chip detail-chip--meta">{trade.tempo_grafico}</span>
            ) : null}
            {behaviorChips.map((chip) => (
              <span key={chip.key} className="detail-chip detail-chip--behavior">
                {chip.label}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="detail-chips__corner detail-chips__corner--bottom">
        <div className="detail-chips__group">
          {trade.tipo_operacao ? (
            <span
              className={`detail-chip detail-chip--direction ${
                trade.tipo_operacao === OP_BUY
                  ? 'detail-chip--compra'
                  : 'detail-chip--venda'
              }`}
            >
              {trade.tipo_operacao.toUpperCase()}
            </span>
          ) : null}

          {setupTrimmed ? (
            <span className="detail-chip detail-chip--setup">{setupTrimmed}</span>
          ) : (
            <button
              type="button"
              className="detail-chip detail-chip--setup detail-chip--setup-action"
              onClick={() => onEdit(trade)}
            >
              Nomear setup
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

TradeDetailImageBadges.propTypes = {
  trade: PropTypes.object,
  onEdit: PropTypes.func.isRequired
}
