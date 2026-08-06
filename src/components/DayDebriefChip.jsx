import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { NotebookPen, X } from 'lucide-react'

import {
  DAY_DEBRIEF_MAX_CHARS,
  DAY_DEBRIEF_PLACEHOLDER,
  previewDayDebriefNota
} from '@shared/diary/dayDebriefPolicy.js'
import { useAtlasAccess } from '../hooks/useAtlasAccess'
import { upsertDayDebriefNota } from '../services/dayDebriefClient'
import { useToast } from './Toast'
import VoiceRecordButton from './VoiceRecordButton'
import './DayIrrfChip.css'
import './DayDebriefChip.css'

const POPOVER_ESTIMATED_HEIGHT = 340

/**
 * Chip de debrief do pregão — nota qualitativa O(1) no separator do dia.
 */
export default function DayDebriefChip({ dateKey, debriefRow, onUpdated }) {
  const toast = useToast()
  const { isAtlasConfigured, isCheckingAtlasAccess } = useAtlasAccess()
  const atlasBlocked = !isCheckingAtlasAccess && !isAtlasConfigured
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState('top')
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const popoverRef = useRef(null)
  const triggerRef = useRef(null)
  const textareaRef = useRef(null)

  const notaAtual = debriefRow?.nota_dia || null
  const preview = previewDayDebriefNota(notaAtual)
  const hasNota = Boolean(preview)

  useEffect(() => {
    if (!open) return
    setDraft(notaAtual || '')

    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      const spaceAbove = rect.top
      const spaceBelow = window.innerHeight - rect.bottom
      const shouldFlipDown = spaceAbove < POPOVER_ESTIMATED_HEIGHT && spaceBelow > spaceAbove
      setPlacement(shouldFlipDown ? 'bottom' : 'top')
    }
  }, [open, notaAtual])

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
    const raf = requestAnimationFrame(() => textareaRef.current?.focus())
    return () => {
      document.removeEventListener('click', onDocClick, true)
      document.removeEventListener('keydown', onKeyDown)
      cancelAnimationFrame(raf)
    }
  }, [open])

  if (!dateKey) return null

  const handleSave = async (e) => {
    e?.preventDefault?.()
    setSaving(true)
    try {
      const res = await upsertDayDebriefNota(dateKey, draft)
      if (res?.success) {
        await onUpdated?.(res.data)
        toast.success(res.data?.notaDia ? 'Debrief do dia salvo.' : 'Debrief do dia removido.')
        setOpen(false)
        return
      }
      toast.error(res?.message || 'Não foi possível salvar o debrief.')
    } catch (err) {
      toast.error(err?.message || 'Erro ao salvar o debrief.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="day-irrf-chip-wrap" ref={popoverRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`day-irrf-chip day-debrief-chip ${hasNota ? 'day-debrief-chip--filled' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Debrief do dia — fechamento qualitativo em um único texto."
      >
        <NotebookPen size={12} className="day-debrief-chip__icon" aria-hidden />
        <span className="day-irrf-chip__label">Debrief</span>
        {hasNota ? <span className="day-irrf-chip__value">{preview}</span> : null}
      </button>

      {open ? (
        <div
          className={`day-irrf-popover day-irrf-popover--${placement} day-debrief-popover`}
          role="dialog"
          aria-label="Debrief do dia"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="day-irrf-popover__accent" aria-hidden="true" />

          <header className="day-irrf-popover__header">
            <span className="day-irrf-popover__icon" aria-hidden="true">
              <NotebookPen size={16} strokeWidth={1.75} />
            </span>
            <div className="day-irrf-popover__heading">
              <span className="day-irrf-popover__title">Debrief do dia</span>
              <span className="day-irrf-popover__subtitle">Fechamento qualitativo do pregão</span>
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

          <form
            className="day-irrf-popover__form"
            onSubmit={handleSave}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <p className="day-debrief-popover__hint">
              Um fechamento do pregão — não precisa repetir trade a trade.
            </p>
            <textarea
              ref={textareaRef}
              className="day-debrief-popover__textarea"
              value={draft}
              maxLength={DAY_DEBRIEF_MAX_CHARS}
              placeholder={DAY_DEBRIEF_PLACEHOLDER}
              disabled={saving}
              rows={7}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="day-debrief-popover__meta">
              <VoiceRecordButton
                atlasBlocked={atlasBlocked}
                disabled={saving}
                label="Falar"
                onTranscript={(text) => {
                  setDraft((prev) => {
                    const current = prev.trim()
                    if (!current) return text
                    return `${current}\n\n${text}`
                  })
                }}
              />
              <span>
                {draft.trim().length}/{DAY_DEBRIEF_MAX_CHARS}
              </span>
            </div>
            <div className="day-irrf-popover__actions">
              <button
                type="button"
                className="day-irrf-popover__btn day-irrf-popover__btn--ghost"
                disabled={saving}
                onClick={() => setOpen(false)}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="day-irrf-popover__btn day-irrf-popover__btn--primary"
                disabled={saving}
              >
                {saving ? 'Salvando…' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}

DayDebriefChip.propTypes = {
  dateKey: PropTypes.string.isRequired,
  debriefRow: PropTypes.shape({
    date_key: PropTypes.string,
    nota_dia: PropTypes.string
  }),
  onUpdated: PropTypes.func
}
