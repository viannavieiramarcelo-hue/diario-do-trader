import { useState, useRef, useEffect } from 'react'
import PropTypes from 'prop-types'
import { formatCurrency } from '../utils'
import { resolveDayIrrfDisplay } from '../utils/math/dayFiscal'
import { useToast } from './Toast'
import { api, apiRuntime } from '../services/apiClient'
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

export default function DayIrrfChip({ trades, dateKey, pregaoRow, onUpdated }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const popoverRef = useRef(null)

  const fiscal = resolveDayIrrfDisplay({ trades, pregaoRow })
  const { irrf, irrfAuto, liquidoFiscalDia, dayTradeCount, isManual } = fiscal

  useEffect(() => {
    if (open) setDraft(String(irrf))
  }, [open, irrf])

  useEffect(() => {
    if (!open) return undefined
    const onDocClick = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('click', onDocClick, true)
    return () => document.removeEventListener('click', onDocClick, true)
  }, [open])

  if (dayTradeCount === 0) return null

  const handleSaveManual = async (e) => {
    e?.preventDefault?.()
    if (!apiRuntime.isElectron()) {
      toast.error('Edição manual de IRRF disponível apenas no app desktop por enquanto.')
      return
    }
    const irrfValue = parseIrrfDraft(draft)
    if (irrfValue == null) {
      toast.error('Informe um valor válido para o IRRF (≥ 0).')
      return
    }
    setSaving(true)
    try {
      const res = await api.pregaoFiscal.setManual(dateKey, irrfValue)
      if (res?.success) {
        await onUpdated?.(res.data)
        toast.success('IRRF manual salvo para o pregão.')
        setOpen(false)
        return
      }
      toast.error(res?.message || 'Não foi possível salvar o IRRF manual.')
    } catch (err) {
      toast.error(err?.message || 'Erro ao salvar o IRRF manual.')
    } finally {
      setSaving(false)
    }
  }

  const handleResetAuto = async () => {
    if (!apiRuntime.isElectron()) {
      toast.error('Restauração automática de IRRF disponível apenas no app desktop por enquanto.')
      return
    }
    setSaving(true)
    try {
      const res = await api.pregaoFiscal.resetAuto(dateKey)
      if (res?.success) {
        await onUpdated?.(res.data)
        toast.success('IRRF voltou ao cálculo automático.')
        setOpen(false)
        return
      }
      toast.error(res?.message || 'Não foi possível restaurar o IRRF automático.')
    } catch (err) {
      toast.error(err?.message || 'Erro ao restaurar o IRRF automático.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="day-irrf-chip-wrap" ref={popoverRef}>
      <button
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
          className="day-irrf-popover"
          role="dialog"
          aria-label="IRRF do pregão"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="day-irrf-popover__hint">
            1% sobre o líquido operacional do dia (bruto − custos), só Day Trade fechado.
          </p>
          <p className="day-irrf-popover__meta">
            Líquido do dia: <strong>{formatCurrency(liquidoFiscalDia)}</strong>
            <br />
            Automático: <strong>{formatCurrency(irrfAuto)}</strong>
            <br />
            {dayTradeCount} trade{dayTradeCount !== 1 ? 's' : ''} no cálculo
          </p>
          <form
            className="day-irrf-popover__form"
            onSubmit={handleSaveManual}
            onMouseDown={(e) => e.stopPropagation()}
          >
          <label className="day-irrf-popover__field">
            IRRF retido (R$)
            <input
              type="number"
              step="0.01"
              min="0"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <div className="day-irrf-popover__actions">
            <button
              type="submit"
              className="day-irrf-popover__btn day-irrf-popover__btn--primary"
              disabled={saving}
            >
              Salvar manual
            </button>
            <button
              type="button"
              className="day-irrf-popover__btn"
              disabled={saving}
              onClick={handleResetAuto}
            >
              Usar automático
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
