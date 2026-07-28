import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { FileDown, Loader2, RotateCcw, Save, Sparkles, Lightbulb } from 'lucide-react'

import AtlasByokBanner from './AtlasByokBanner'
import { useAtlas } from '../hooks/useAtlas'
import { useAtlasAccess } from '../hooks/useAtlasAccess'
import { useTrades } from '../hooks/useTrades'
import { useToast } from './Toast'
import { getAtlasErrorToastMessage } from '../utils/atlasErrors'
import {
  buildTradeReviewPayload,
  parseTradeAtlasReview,
  serializeTradeAtlasReview,
  tradeHasReviewableContent
} from '../utils/atlasTradeReview'
import { printAtlasTradeReview } from '../utils/atlasReportPdf'
import { formatCurrency } from '../utils/math/index'
import { parseMarkdown } from '../utils/markdownParser'
import './AtlasTradeReviewPanel.css'
import './MarkdownContent.css'

function formatProcessNote(note) {
  const n = Number(note)
  if (!Number.isFinite(n)) return null
  return Math.max(1, Math.min(10, Math.round(n)))
}

function formatSavedAt(iso) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function AtlasTradeReviewPanel({ trade, metrics }) {
  const { reviewTrade } = useAtlas()
  const { updateTrade } = useTrades()
  const { isAtlasConfigured, isCheckingAtlasAccess } = useAtlasAccess()
  const toast = useToast()

  const atlasBlocked = !isCheckingAtlasAccess && !isAtlasConfigured
  const canReview = tradeHasReviewableContent(trade)

  const [isReviewing, setIsReviewing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  /** Revisão recém-gerada ainda não persistida (ou substituindo a salva). */
  const [draftReview, setDraftReview] = useState(null)
  /** Espelho local após salvar — sobrevive a sync da lista sem `atlas_analysis`. */
  const [optimisticSaved, setOptimisticSaved] = useState(null)
  const [error, setError] = useState(null)

  const persistedReview = useMemo(() => {
    const fromTrade = parseTradeAtlasReview(trade?.atlas_analysis)
    return fromTrade || optimisticSaved
  }, [trade?.atlas_analysis, optimisticSaved])

  const displayReview = draftReview || persistedReview
  const isDraft = Boolean(draftReview)
  const isPersistedView = Boolean(displayReview) && !isDraft

  useEffect(() => {
    setDraftReview(null)
    setOptimisticSaved(null)
    setError(null)
    setIsReviewing(false)
    setIsSaving(false)
  }, [trade?.id])

  useEffect(() => {
    if (parseTradeAtlasReview(trade?.atlas_analysis)) {
      setOptimisticSaved(null)
    }
  }, [trade?.atlas_analysis])

  const handleReview = async () => {
    if (!canReview || atlasBlocked || isReviewing) return

    const tradePayload = buildTradeReviewPayload(trade, metrics)
    if (!tradePayload) {
      toast.error('Não foi possível montar os dados do trade para revisão.')
      return
    }

    setIsReviewing(true)
    setError(null)

    try {
      const res = await reviewTrade(tradePayload)
      if (res.success && res.data) {
        setDraftReview(res.data)
      } else {
        const message = getAtlasErrorToastMessage(res.message)
        setError(message)
        toast.error(message)
      }
    } catch (err) {
      const message = getAtlasErrorToastMessage(err?.message)
      setError(message)
      toast.error(message)
    } finally {
      setIsReviewing(false)
    }
  }

  const persistTradeFields = async (partial) => {
    if (!trade?.id || isSaving) return false

    setIsSaving(true)
    try {
      const res = await updateTrade({ ...trade, ...partial })
      if (res.success) {
        const appliedLesson = Boolean(partial.aprendizado)
        toast.success(appliedLesson ? 'Regra aplicada à lição aprendida.' : 'Revisão salva no trade.')
        return true
      }
      toast.error(res.message || 'Falha ao salvar a revisão.')
      return false
    } catch (err) {
      toast.error(err?.message || 'Falha ao salvar a revisão.')
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveFeedback = async () => {
    if (!draftReview?.mentor_feedback) return

    const savedAt = new Date().toISOString()
    const serialized = serializeTradeAtlasReview(draftReview, { savedAt })
    if (!serialized) {
      toast.error('Revisão incompleta — nada para salvar.')
      return
    }

    const parsed = parseTradeAtlasReview(serialized)
    const ok = await persistTradeFields({ atlas_analysis: serialized })
    if (ok && parsed) {
      setOptimisticSaved(parsed)
      setDraftReview(null)
    }
  }

  const handleApplyLesson = async () => {
    const source = draftReview || persistedReview
    if (!source?.regra_acionavel) return

    const savedAt = new Date().toISOString()
    const serialized =
      serializeTradeAtlasReview(
        {
          mentor_feedback: source.mentor_feedback,
          coerencia: source.coerencia,
          regra_acionavel: source.regra_acionavel,
          processo_nota: source.processo_nota
        },
        { savedAt }
      ) || trade.atlas_analysis

    const ok = await persistTradeFields({
      atlas_analysis: serialized,
      aprendizado: source.regra_acionavel
    })

    if (ok) {
      const parsed = parseTradeAtlasReview(serialized)
      if (parsed) setOptimisticSaved(parsed)
      setDraftReview(null)
    }
  }

  const handleExportPdf = () => {
    if (!displayReview) return

    const opened = printAtlasTradeReview(displayReview, {
      generatedAt: displayReview.saved_at || undefined,
      ativo: trade?.ativo,
      direcao: trade?.tipo_operacao,
      setup: trade?.setup,
      liquidoLabel:
        metrics?.liquido != null && Number.isFinite(Number(metrics.liquido))
          ? formatCurrency(metrics.liquido)
          : undefined,
      rMultipleLabel:
        metrics?.rMultiple != null && Number.isFinite(Number(metrics.rMultiple))
          ? `${Number(metrics.rMultiple).toFixed(2)}R`
          : undefined
    })

    if (!opened) {
      toast.error('O navegador bloqueou a janela de impressão. Libere pop-ups para exportar.')
    }
  }

  const processNote = formatProcessNote(displayReview?.processo_nota)
  const savedAtLabel = formatSavedAt(persistedReview?.saved_at)

  return (
    <section className="atlas-trade-review" aria-label="Revisão ATLAS do trade">
      <header className="atlas-trade-review__head">
        <div className="atlas-trade-review__brand">
          <span className="atlas-trade-review__icon" aria-hidden>
            <Sparkles size={16} />
          </span>
          <div>
            <h3 className="atlas-trade-review__title">Mentor ATLAS</h3>
            <p className="atlas-trade-review__subtitle">
              Revisão honesta do processo — coerência, erros e 1 regra para o próximo pregão.
            </p>
          </div>
        </div>

        <div className="atlas-trade-review__head-actions">
          {displayReview && !isReviewing ? (
            <button
              type="button"
              className="atlas-trade-review__btn atlas-trade-review__btn--ghost"
              onClick={handleExportPdf}
              title="Exportar esta revisão em PDF (via impressão do navegador)"
            >
              <FileDown size={14} aria-hidden />
              PDF
            </button>
          ) : null}

          {!atlasBlocked && canReview ? (
            <button
              type="button"
              className="atlas-trade-review__cta"
              onClick={handleReview}
              disabled={isReviewing || isSaving}
            >
              {isReviewing ? (
                <>
                  <Loader2 size={14} className="spinner" />
                  Revisando…
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  {displayReview ? 'Nova revisão' : 'Revisar com ATLAS'}
                </>
              )}
            </button>
          ) : null}
        </div>
      </header>

      {atlasBlocked ? <AtlasByokBanner compact /> : null}

      {!atlasBlocked && !canReview ? (
        <p className="atlas-trade-review__hint" role="status">
          Adicione setup ou narrativa (contexto, execução ou lição) para pedir uma revisão do mentor.
          Em trades só com métricas, isso é opcional.
        </p>
      ) : null}

      {isReviewing ? (
        <div className="atlas-trade-review__loading" role="status" aria-live="polite" aria-busy="true">
          <Loader2 size={18} className="spinner" />
          <span>ATLAS está revisando o trade…</span>
        </div>
      ) : null}

      {error && !isReviewing ? (
        <div className="atlas-trade-review__error" role="alert">
          <p>{error}</p>
          <button type="button" className="atlas-trade-review__retry" onClick={handleReview}>
            <RotateCcw size={14} />
            Tentar de novo
          </button>
        </div>
      ) : null}

      {displayReview && !isReviewing ? (
        <div className="atlas-trade-review__result">
          <div className="atlas-trade-review__status-row">
            {processNote != null ? (
              <div
                className="atlas-trade-review__score"
                aria-label={`Nota de processo ${processNote} de 10`}
              >
                <span className="atlas-trade-review__score-value">{processNote}</span>
                <span className="atlas-trade-review__score-label">/10 processo</span>
              </div>
            ) : null}

            {isPersistedView ? (
              <span className="atlas-trade-review__badge" title={savedAtLabel || undefined}>
                Salva{savedAtLabel ? ` · ${savedAtLabel}` : ''}
              </span>
            ) : (
              <span className="atlas-trade-review__badge atlas-trade-review__badge--draft">
                Não salva
              </span>
            )}
          </div>

          <article className="atlas-trade-review__block">
            <h4>Feedback do mentor</h4>
            <div
              className="markdown-content"
              dangerouslySetInnerHTML={{
                __html: parseMarkdown(displayReview.mentor_feedback || '')
              }}
            />
          </article>

          {displayReview.coerencia ? (
            <article className="atlas-trade-review__block atlas-trade-review__block--coherence">
              <h4>Checagem de coerência</h4>
              <div
                className="markdown-content"
                dangerouslySetInnerHTML={{ __html: parseMarkdown(displayReview.coerencia) }}
              />
            </article>
          ) : null}

          {displayReview.regra_acionavel ? (
            <article className="atlas-trade-review__block atlas-trade-review__block--rule">
              <h4>
                <Lightbulb size={14} aria-hidden /> Regra acionável
              </h4>
              <div
                className="markdown-content"
                dangerouslySetInnerHTML={{
                  __html: parseMarkdown(displayReview.regra_acionavel)
                }}
              />
            </article>
          ) : null}

          <div className="atlas-trade-review__actions">
            {isDraft ? (
              <button
                type="button"
                className="atlas-trade-review__btn atlas-trade-review__btn--primary"
                onClick={handleSaveFeedback}
                disabled={isSaving}
              >
                {isSaving ? <Loader2 size={14} className="spinner" /> : <Save size={14} />}
                Salvar feedback
              </button>
            ) : null}
            <button
              type="button"
              className="atlas-trade-review__btn"
              onClick={handleApplyLesson}
              disabled={isSaving || !displayReview.regra_acionavel}
            >
              <Lightbulb size={14} />
              Aplicar regra à lição
            </button>
            <button
              type="button"
              className="atlas-trade-review__btn atlas-trade-review__btn--ghost"
              onClick={handleExportPdf}
              title="Exportar esta revisão em PDF"
            >
              <FileDown size={14} />
              Salvar PDF
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}

AtlasTradeReviewPanel.propTypes = {
  trade: PropTypes.object.isRequired,
  metrics: PropTypes.object
}
