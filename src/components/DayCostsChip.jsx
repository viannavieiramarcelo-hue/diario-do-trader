import { useState, useRef, useEffect } from 'react'
import PropTypes from 'prop-types'
import { Wallet, X } from 'lucide-react'
import { formatCurrency, toSafeNumber } from '../utils'
import { roundFloat } from '../utils/math/core'
import { useToast } from './Toast'
import { usePregaoFiscalMutations } from '../hooks/usePregaoFiscalMutations'
import './DayIrrfChip.css'

function parseCostsDraft(value) {
  const normalized = String(value ?? '')
    .trim()
    .replace(/\s/g, '')
    .replace(',', '.')
  if (normalized === '') return null
  const n = parseFloat(normalized)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

/** Altura aproximada do popover — usada para decidir se abre acima ou abaixo. */
const POPOVER_ESTIMATED_HEIGHT = 300

/**
 * Chip de custos do pregão (nota de corretagem), ao lado do chip de IRRF.
 * O total informado é rateado entre os trades do dia (proporcional aos contratos)
 * pelo backend, alimentando líquido, R-múltiplo, stats e IRPF.
 */
export default function DayCostsChip({ trades, dateKey, pregaoRow, onUpdated }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState('top')
  const [draft, setDraft] = useState('')
  const popoverRef = useRef(null)
  const triggerRef = useRef(null)
  const inputRef = useRef(null)
  const { saving, setCustos } = usePregaoFiscalMutations({ dateKey, onUpdated })

  const tradeCount = trades?.length ?? 0
  // Fallback para dias ainda sem linha em pregao_fiscal: soma dos custos por trade.
  const custosDia =
    pregaoRow?.custos_dia != null
      ? roundFloat(toSafeNumber(pregaoRow.custos_dia), 2)
      : roundFloat(
          (trades ?? []).reduce((sum, t) => sum + toSafeNumber(t.custo_operacional), 0),
          2
        )

  useEffect(() => {
    if (!open) return
    setDraft(String(custosDia))

    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      const spaceAbove = rect.top
      const spaceBelow = window.innerHeight - rect.bottom
      const shouldFlipDown = spaceAbove < POPOVER_ESTIMATED_HEIGHT && spaceBelow > spaceAbove
      setPlacement(shouldFlipDown ? 'bottom' : 'top')
    }
  }, [open, custosDia])

  useEffect(() => {
    if (!open) return undefined
    const onDocClick = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('click', onDocClick, true)
    document.addEventListener('keydown', onKeyDown)
    const raf = requestAnimationFrame(() => inputRef.current?.focus())
    return () => {
      document.removeEventListener('click', onDocClick, true)
      document.removeEventListener('keydown', onKeyDown)
      cancelAnimationFrame(raf)
    }
  }, [open])

  if (tradeCount === 0) return null

  const handleSave = async (e) => {
    e?.preventDefault?.()
    const custosValue = parseCostsDraft(draft)
    if (custosValue == null) {
      toast.error('Informe um valor válido para os custos (≥ 0).')
      return
    }
    const ok = await setCustos(custosValue)
    if (ok) setOpen(false)
  }

  const draftValue = parseCostsDraft(draft)
  const draftMatchesCurrent = draftValue != null && Math.abs(draftValue - custosDia) < 0.005

  return (
    <div className="day-irrf-chip-wrap" ref={popoverRef}>
      <button
        ref={triggerRef}
        type="button"
        className="day-irrf-chip"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Custos do pregão (nota de corretagem). Clique para informar o total do dia."
      >
        <span className="day-irrf-chip__label">Custos</span>
        <span className="day-irrf-chip__value">{formatCurrency(custosDia)}</span>
      </button>

      {open ? (
        <div
          className={`day-irrf-popover day-irrf-popover--${placement}`}
          role="dialog"
          aria-label="Custos do pregão"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="day-irrf-popover__accent" aria-hidden="true" />

          <header className="day-irrf-popover__header">
            <span className="day-irrf-popover__icon" aria-hidden="true">
              <Wallet size={16} strokeWidth={1.75} />
            </span>
            <div className="day-irrf-popover__heading">
              <span className="day-irrf-popover__title">Custos do pregão</span>
              <span className="day-irrf-popover__subtitle">Taxas e corretagem do dia</span>
            </div>
            <button
              type="button"
              className="day-irrf-popover__close"
              onClick={() => setOpen(false)}
              aria-label="Fechar"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </header>

          <dl className="day-irrf-popover__metrics">
            <div className="day-irrf-popover__metric">
              <dt>Custos do dia</dt>
              <dd className="day-irrf-popover__metric-value">{formatCurrency(custosDia)}</dd>
            </div>
            <div className="day-irrf-popover__metric">
              <dt>Trades no dia</dt>
              <dd className="day-irrf-popover__metric-value">{tradeCount}</dd>
            </div>
          </dl>

          <p className="day-irrf-popover__formula">
            Informe o total de custos da nota de corretagem. O valor é rateado entre os trades do
            dia (proporcional aos contratos) e entra no líquido, nas métricas e no IRRF.
          </p>

          <form
            className="day-irrf-popover__form"
            onSubmit={handleSave}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <label className="day-irrf-popover__field">
              <span className="day-irrf-popover__field-label">Custos totais do dia</span>
              <span className="day-irrf-popover__input-wrap">
                <span className="day-irrf-popover__input-prefix" aria-hidden="true">
                  R$
                </span>
                <input
                  ref={inputRef}
                  type="number"
                  step="0.01"
                  min="0"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  inputMode="decimal"
                />
              </span>
            </label>
            <div className="day-irrf-popover__actions">
              <button
                type="submit"
                className="day-irrf-popover__btn day-irrf-popover__btn--primary"
                disabled={saving || draftValue == null || draftMatchesCurrent}
              >
                {saving ? 'Salvando…' : 'Salvar custos'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}

DayCostsChip.propTypes = {
  trades: PropTypes.arrayOf(PropTypes.object).isRequired,
  dateKey: PropTypes.string.isRequired,
  pregaoRow: PropTypes.object,
  onUpdated: PropTypes.func
}
