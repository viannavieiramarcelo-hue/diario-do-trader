import { useState, useRef, useEffect } from 'react'
import PropTypes from 'prop-types'
import { Receipt, Sparkles, Pencil, RotateCcw, X } from 'lucide-react'
import { formatCurrency } from '../utils'
import { resolveDayIrrfDisplay } from '../utils/math/dayFiscal'
import { useToast } from './Toast'
import { usePregaoFiscalMutations } from '../hooks/usePregaoFiscalMutations'
import './DayIrrfChip.css'

function parseIrrfDraft(value) {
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
const POPOVER_ESTIMATED_HEIGHT = 340

export default function DayIrrfChip({ trades, dateKey, pregaoRow, onUpdated }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState('top')
  const [draft, setDraft] = useState('')
  const popoverRef = useRef(null)
  const triggerRef = useRef(null)
  const inputRef = useRef(null)
  const { saving, setManual, resetAuto } = usePregaoFiscalMutations({ dateKey, onUpdated })

  const fiscal = resolveDayIrrfDisplay({ trades, pregaoRow })
  const { irrf, irrfAuto, liquidoFiscalDia, dayTradeCount, isManual } = fiscal

  useEffect(() => {
    if (!open) return
    setDraft(String(irrf))

    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      const spaceAbove = rect.top
      const spaceBelow = window.innerHeight - rect.bottom
      // Abre para cima por padrão; só vira para baixo quando não couber acima
      // e houver mais espaço abaixo (ex.: primeiro pregão no topo da página).
      const shouldFlipDown = spaceAbove < POPOVER_ESTIMATED_HEIGHT && spaceBelow > spaceAbove
      setPlacement(shouldFlipDown ? 'bottom' : 'top')
    }
  }, [open, irrf])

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

  if (dayTradeCount === 0) return null

  const handleSaveManual = async (e) => {
    e?.preventDefault?.()
    const irrfValue = parseIrrfDraft(draft)
    if (irrfValue == null) {
      toast.error('Informe um valor válido para o IRRF (≥ 0).')
      return
    }
    const ok = await setManual(irrfValue)
    if (ok) setOpen(false)
  }

  const handleResetAuto = async () => {
    const ok = await resetAuto()
    if (ok) setOpen(false)
  }

  const liquidoTone = liquidoFiscalDia > 0 ? 'gain' : liquidoFiscalDia < 0 ? 'loss' : 'flat'
  const draftValue = parseIrrfDraft(draft)
  const draftMatchesCurrent = draftValue != null && Math.abs(draftValue - irrf) < 0.005

  return (
    <div className="day-irrf-chip-wrap" ref={popoverRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`day-irrf-chip ${isManual ? 'day-irrf-chip--manual' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={
          isManual
            ? 'IRRF do pregão (valor manual). Clique para editar.'
            : 'IRRF do pregão (calculado). Clique para ajustar.'
        }
      >
        <span className="day-irrf-chip__label">IRRF</span>
        <span className="day-irrf-chip__value">{formatCurrency(irrf)}</span>
        {isManual ? <span className="day-irrf-chip__tag">manual</span> : null}
      </button>

      {open ? (
        <div
          className={`day-irrf-popover day-irrf-popover--${placement}`}
          role="dialog"
          aria-label="IRRF do pregão"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="day-irrf-popover__accent" aria-hidden="true" />

          <header className="day-irrf-popover__header">
            <span className="day-irrf-popover__icon" aria-hidden="true">
              <Receipt size={16} strokeWidth={1.75} />
            </span>
            <div className="day-irrf-popover__heading">
              <span className="day-irrf-popover__title">IRRF do pregão</span>
              <span className="day-irrf-popover__subtitle">Retido na fonte · Day Trade</span>
            </div>
            <span
              className={`day-irrf-popover__status day-irrf-popover__status--${isManual ? 'manual' : 'auto'}`}
            >
              {isManual ? (
                <>
                  <Pencil size={11} aria-hidden="true" /> Manual
                </>
              ) : (
                <>
                  <Sparkles size={11} aria-hidden="true" /> Automático
                </>
              )}
            </span>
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
              <dt>Líquido do dia</dt>
              <dd className={`day-irrf-popover__metric-value day-irrf-popover__metric-value--${liquidoTone}`}>
                {formatCurrency(liquidoFiscalDia)}
              </dd>
            </div>
            <div className="day-irrf-popover__metric">
              <dt>IRRF automático</dt>
              <dd className="day-irrf-popover__metric-value">{formatCurrency(irrfAuto)}</dd>
            </div>
          </dl>

          <p className="day-irrf-popover__formula">
            1% sobre o líquido operacional (bruto − custos) · {dayTradeCount} trade
            {dayTradeCount !== 1 ? 's' : ''} no cálculo
          </p>

          <form
            className="day-irrf-popover__form"
            onSubmit={handleSaveManual}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <label className="day-irrf-popover__field">
              <span className="day-irrf-popover__field-label">IRRF retido</span>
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
                disabled={saving || draftValue == null || (isManual && draftMatchesCurrent)}
              >
                {saving ? 'Salvando…' : 'Salvar manual'}
              </button>
              <button
                type="button"
                className="day-irrf-popover__btn"
                disabled={saving || !isManual}
                onClick={handleResetAuto}
                title={
                  isManual ? 'Voltar ao valor calculado automaticamente' : 'Já está no valor automático'
                }
              >
                <RotateCcw size={13} aria-hidden="true" /> Usar automático
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}

DayIrrfChip.propTypes = {
  trades: PropTypes.arrayOf(PropTypes.object).isRequired,
  dateKey: PropTypes.string.isRequired,
  pregaoRow: PropTypes.object,
  onUpdated: PropTypes.func
}
