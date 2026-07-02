import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Eye, EyeOff } from 'lucide-react'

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

export default function TradeDetailImageBadges({ trade, dimmed = false }) {
  const [tagsVisible, setTagsVisible] = useState(true)

  useEffect(() => {
    setTagsVisible(true)
  }, [trade?.id])

  if (!trade) return null

  const behaviorChips = buildBehaviorChips(trade)
  if (behaviorChips.length === 0) return null

  const hideTags = dimmed || !tagsVisible

  return (
    <div className="detail-chips-mount" aria-label="Comportamento do trade">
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
        <div className="detail-chips__corner detail-chips__corner--top">
          <div className="detail-chips__group">
            {behaviorChips.map((chip) => (
              <span key={chip.key} className={`detail-chip detail-chip--${chip.variant}`}>
                {chip.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

TradeDetailImageBadges.propTypes = {
  trade: PropTypes.object,
  dimmed: PropTypes.bool
}
