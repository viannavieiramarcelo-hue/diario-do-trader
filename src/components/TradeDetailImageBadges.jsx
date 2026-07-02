import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Eye, EyeOff } from 'lucide-react'
import { OP_BUY } from '../utils'

function seguiuPlanoLabel(value) {
  if (value === 1 || value === true) return 'Seguiu o plano'
  if (value === 0 || value === false) return 'Fora do plano'
  return null
}

function buildBehaviorChips(trade) {
  const chips = []

  if (trade.estado_emocional) {
    chips.push({ key: 'emo', label: trade.estado_emocional, variant: 'emotion' })
  }

  const planoLabel = seguiuPlanoLabel(trade.seguiu_plano)
  if (planoLabel) {
    const followed = trade.seguiu_plano === 1 || trade.seguiu_plano === true
    chips.push({
      key: 'plano',
      label: planoLabel,
      variant: followed ? 'discipline-ok' : 'discipline-off'
    })
  }

  return chips
}

function buildMetaChips(trade) {
  return [
    trade.tipo_ativo ? { key: 'tipo', label: trade.tipo_ativo } : null,
    trade.tempo_grafico ? { key: 'tf', label: trade.tempo_grafico } : null,
    trade.contexto_mercado ? { key: 'ctx', label: trade.contexto_mercado } : null
  ].filter(Boolean)
}

export default function TradeDetailImageBadges({ trade, onEdit, dimmed = false }) {
  const [tagsVisible, setTagsVisible] = useState(true)

  useEffect(() => {
    setTagsVisible(true)
  }, [trade?.id])

  if (!trade) return null

  const setupTrimmed = trade.setup?.trim()
  const behaviorChips = buildBehaviorChips(trade)
  const metaChips = buildMetaChips(trade)
  const hasOperation = Boolean(trade.tipo_operacao || setupTrimmed)
  const hasBottom = metaChips.length > 0 || hasOperation || !setupTrimmed
  const hideTags = dimmed || !tagsVisible

  return (
    <div className="detail-chips-mount" aria-label="Detalhes do trade">
      <button
        type="button"
        className="detail-chips-toggle"
        onClick={() => setTagsVisible((visible) => !visible)}
        aria-pressed={tagsVisible}
        aria-label={tagsVisible ? 'Ocultar tags do trade' : 'Mostrar tags do trade'}
        title={tagsVisible ? 'Ocultar tags' : 'Mostrar tags'}
      >
        {tagsVisible ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
      </button>

      <div
        className={`detail-chips ${hideTags ? 'detail-chips--dimmed' : ''}`}
        aria-hidden={hideTags}
      >
      {behaviorChips.length > 0 ? (
        <div className="detail-chips__corner detail-chips__corner--top">
          <div className="detail-chips__group">
            {behaviorChips.map((chip) => (
              <span key={chip.key} className={`detail-chip detail-chip--${chip.variant}`}>
                {chip.label}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {hasBottom ? (
        <div className="detail-chips__corner detail-chips__corner--bottom">
          {metaChips.length > 0 ? (
            <div className="detail-chips__meta" role="group" aria-label="Contexto técnico">
              {metaChips.map((chip) => (
                <span key={chip.key} className="detail-chip detail-chip--meta">
                  {chip.label}
                </span>
              ))}
            </div>
          ) : null}

          <div className="detail-chips__operation" role="group" aria-label="Operação">
            {trade.tipo_operacao ? (
              <span
                className={`detail-chip detail-chip--direction detail-chip--readonly ${
                  trade.tipo_operacao === OP_BUY ? 'detail-chip--compra' : 'detail-chip--venda'
                }`}
                aria-label={`Direção: ${trade.tipo_operacao}`}
              >
                {trade.tipo_operacao.toUpperCase()}
              </span>
            ) : null}

            {setupTrimmed ? (
              <span
                className="detail-chip detail-chip--setup detail-chip--readonly"
                aria-label={`Setup: ${setupTrimmed}`}
              >
                {setupTrimmed}
              </span>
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
      ) : null}
      </div>
    </div>
  )
}

TradeDetailImageBadges.propTypes = {
  trade: PropTypes.object,
  onEdit: PropTypes.func.isRequired,
  dimmed: PropTypes.bool
}
