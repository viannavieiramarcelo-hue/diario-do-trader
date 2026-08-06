import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Check, CheckCircle2, Loader2, XCircle } from 'lucide-react'

import { tradePropType } from '../types/tradePropTypes'
import { useToast } from './Toast'
import { useTrades } from '../hooks/useTrades'
import { api } from '../services/apiClient'
import {
  BEHAVIORAL_SIGNAL_KEYS,
  getMissingBehavioralFields,
  hasBehavioralSignal,
  hasSetupSignal
} from '../utils/behavioralCategorization'
import { MARKET_CONTEXT_OPTIONS } from '../utils/constants'
import { isSeguiuPlanoNao, isSeguiuPlanoSim } from '@shared/trade/seguiuPlano.js'
import EmotionalStateChips from './EmotionalStateChips'
import './TradeQuickComplete.css'

const MARKET_CONTEXT_SHORT = {
  'Tendência Alta': 'Alta',
  'Tendência Baixa': 'Baixa',
  Lateral: 'Lateral',
  Abertura: 'Abertura'
}

/**
 * Caminho rápido (≈10s): preenche o sinal comportamental com 1 tap por campo.
 * Persistência imediata via patchTradeQualitative — sem abrir o TradeModal.
 */
export default function TradeQuickComplete({
  trade,
  onOpenFull,
  onSignalComplete,
  showHeader = true,
  drawdownMode = false
}) {
  const toast = useToast()
  const { patchTradeQualitative } = useTrades()
  const setupListId = useId().replace(/:/g, '') + '-quick-setups'

  const [savingField, setSavingField] = useState(null)
  const savingRef = useRef(false)
  const [setupOptions, setSetupOptions] = useState([])
  const [setupDraft, setSetupDraft] = useState(() =>
    hasSetupSignal(trade.setup) ? String(trade.setup).trim() : ''
  )

  useEffect(() => {
    setSetupDraft(hasSetupSignal(trade.setup) ? String(trade.setup).trim() : '')
  }, [trade.id, trade.setup])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await api.getDistinctSetups()
        if (cancelled || !res?.success || !Array.isArray(res.data)) return
        setSetupOptions(
          res.data
            .map((opt) => String(opt?.value ?? '').trim())
            .filter(Boolean)
            .slice(0, 8)
        )
      } catch {
        // autocomplete opcional
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const missingKeys = useMemo(
    () => new Set(getMissingBehavioralFields(trade).map((f) => f.key)),
    [trade]
  )
  const filledCount = BEHAVIORAL_SIGNAL_KEYS.length - missingKeys.size

  const patchField = useCallback(
    async (partial) => {
      if (!trade?.id || savingRef.current) return false
      const field = Object.keys(partial)[0]
      savingRef.current = true
      setSavingField(field)
      try {
        const res = await patchTradeQualitative(trade.id, partial)
        if (!res.success) {
          toast.error(res.message || 'Falha ao salvar categorização.')
          return false
        }
        const merged = { ...trade, ...partial, ...(res.data || {}) }
        if (hasBehavioralSignal(merged) && typeof onSignalComplete === 'function') {
          onSignalComplete(merged)
        }
        return true
      } catch (err) {
        toast.error(err?.message || 'Falha ao salvar categorização.')
        return false
      } finally {
        savingRef.current = false
        setSavingField(null)
      }
    },
    [onSignalComplete, patchTradeQualitative, toast, trade]
  )

  const handleSetupChip = (value) => {
    const next = hasSetupSignal(trade.setup) && trade.setup === value ? null : value
    setSetupDraft(next || '')
    void patchField({ setup: next })
  }

  const commitSetupDraft = () => {
    const trimmed = setupDraft.trim()
    const current = hasSetupSignal(trade.setup) ? String(trade.setup).trim() : ''
    if (trimmed === current) return
    if (!trimmed) {
      void patchField({ setup: null })
      return
    }
    void patchField({ setup: trimmed })
  }

  const handleContext = (value) => {
    const next = trade.contexto_mercado === value ? null : value
    void patchField({ contexto_mercado: next })
  }

  const handleEmotion = (e) => {
    void patchField({ estado_emocional: e.target.value || null })
  }

  const handlePlan = (value) => {
    const current = trade.seguiu_plano
    const next =
      (value === 1 && isSeguiuPlanoSim(current)) || (value === 0 && isSeguiuPlanoNao(current))
        ? null
        : value
    void patchField({ seguiu_plano: next })
  }

  const busy = Boolean(savingField)

  return (
    <div
      className="quick-complete"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      role="group"
      aria-label="Completar sinal comportamental"
    >
      {showHeader ? (
        <div className="quick-complete__head">
          <p className="quick-complete__title">
            {drawdownMode ? 'Sinal opcional (10s)' : 'Sinal comportamental'}
          </p>
          <span className="quick-complete__progress" aria-live="polite">
            {filledCount}/{BEHAVIORAL_SIGNAL_KEYS.length}
            {busy ? <Loader2 size={12} className="quick-complete__spinner" aria-hidden /> : null}
          </span>
        </div>
      ) : null}

      <div className="quick-complete__field" data-pending={missingKeys.has('setup') || undefined}>
        <div className="quick-complete__label-row">
          <span className="quick-complete__label">Setup</span>
          {!missingKeys.has('setup') ? (
            <Check size={12} className="quick-complete__ok" aria-label="Preenchido" />
          ) : null}
        </div>
        {setupOptions.length > 0 ? (
          <div className="quick-complete__chips" role="group" aria-label="Setups recentes">
            {setupOptions.map((opt) => {
              const active = hasSetupSignal(trade.setup) && trade.setup === opt
              return (
                <button
                  key={opt}
                  type="button"
                  className={`quick-complete__chip ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  disabled={busy}
                  onClick={() => handleSetupChip(opt)}
                >
                  {opt}
                </button>
              )
            })}
          </div>
        ) : null}
        <input
          className="quick-complete__input"
          type="text"
          value={setupDraft}
          list={setupListId}
          placeholder="Ou digite o setup"
          maxLength={80}
          disabled={busy}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setSetupDraft(e.target.value)}
          onBlur={commitSetupDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commitSetupDraft()
              e.currentTarget.blur()
            }
          }}
        />
        <datalist id={setupListId}>
          {setupOptions.map((opt) => (
            <option key={opt} value={opt} />
          ))}
        </datalist>
      </div>

      <div
        className="quick-complete__field"
        data-pending={missingKeys.has('contexto_mercado') || undefined}
      >
        <div className="quick-complete__label-row">
          <span className="quick-complete__label">Contexto de mercado</span>
          {!missingKeys.has('contexto_mercado') ? (
            <Check size={12} className="quick-complete__ok" aria-label="Preenchido" />
          ) : null}
        </div>
        <div className="quick-complete__chips" role="radiogroup" aria-label="Contexto de mercado">
          {MARKET_CONTEXT_OPTIONS.map((opt) => {
            const active = trade.contexto_mercado === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                className={`quick-complete__chip ${active ? 'is-active' : ''}`}
                disabled={busy}
                onClick={() => handleContext(opt.value)}
              >
                {MARKET_CONTEXT_SHORT[opt.value] || opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div
        className="quick-complete__field"
        data-pending={missingKeys.has('estado_emocional') || undefined}
      >
        <div className="quick-complete__label-row">
          <span className="quick-complete__label">Emoção</span>
          {!missingKeys.has('estado_emocional') ? (
            <Check size={12} className="quick-complete__ok" aria-label="Preenchido" />
          ) : null}
        </div>
        <div className={`quick-complete__emotion ${busy ? 'is-busy' : ''}`}>
          <EmotionalStateChips
            value={trade.estado_emocional || null}
            onChange={handleEmotion}
          />
        </div>
      </div>

      <div
        className="quick-complete__field"
        data-pending={missingKeys.has('seguiu_plano') || undefined}
      >
        <div className="quick-complete__label-row">
          <span className="quick-complete__label">Seguiu o plano?</span>
          {!missingKeys.has('seguiu_plano') ? (
            <Check size={12} className="quick-complete__ok" aria-label="Preenchido" />
          ) : null}
        </div>
        <div className="quick-complete__plan" role="group" aria-label="Seguiu o plano">
          <button
            type="button"
            className={`quick-complete__plan-btn quick-complete__plan-btn--sim ${
              isSeguiuPlanoSim(trade.seguiu_plano) ? 'is-active' : ''
            }`}
            aria-pressed={isSeguiuPlanoSim(trade.seguiu_plano)}
            disabled={busy}
            onClick={() => handlePlan(1)}
          >
            <CheckCircle2 size={14} aria-hidden />
            Sim
          </button>
          <button
            type="button"
            className={`quick-complete__plan-btn quick-complete__plan-btn--nao ${
              isSeguiuPlanoNao(trade.seguiu_plano) ? 'is-active' : ''
            }`}
            aria-pressed={isSeguiuPlanoNao(trade.seguiu_plano)}
            disabled={busy}
            onClick={() => handlePlan(0)}
          >
            <XCircle size={14} aria-hidden />
            Não
          </button>
        </div>
      </div>

      {typeof onOpenFull === 'function' && !drawdownMode ? (
        <button
          type="button"
          className="quick-complete__full-link"
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation()
            onOpenFull(trade)
          }}
        >
          Abrir diário completo
        </button>
      ) : null}
    </div>
  )
}

TradeQuickComplete.propTypes = {
  trade: tradePropType.isRequired,
  onOpenFull: PropTypes.func,
  onSignalComplete: PropTypes.func,
  showHeader: PropTypes.bool,
  drawdownMode: PropTypes.bool
}
