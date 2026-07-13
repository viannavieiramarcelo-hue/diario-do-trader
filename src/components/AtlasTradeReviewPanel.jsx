import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Loader2, RotateCcw, Save, Sparkles, Lightbulb } from 'lucide-react'

import AtlasByokBanner from './AtlasByokBanner'
import { useAtlas } from '../hooks/useAtlas'
import { useAtlasAccess } from '../hooks/useAtlasAccess'
import { useTrades } from '../hooks/useTrades'
import { useToast } from './Toast'
import { getAtlasErrorToastMessage } from '../utils/atlasErrors'
import {
  buildTradeReviewPayload,
  tradeHasReviewableContent
} from '../utils/atlasTradeReview'
import { parseMarkdown } from '../utils/markdownParser'
import './AtlasTradeReviewPanel.css'
import './MarkdownContent.css'

function formatProcessNote(note) {
  const n = Number(note)
  if (!Number.isFinite(n)) return null
  return Math.max(1, Math.min(10, Math.round(n)))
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
  const [review, setReview] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    setReview(null)
    setError(null)
    setIsReviewing(false)
    setIsSaving(false)
  }, [trade?.id])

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
        setReview(res.data)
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
    if (!review?.mentor_feedback) return
    await persistTradeFields({ atlas_analysis: review.mentor_feedback })
  }

  const handleApplyLesson = async () => {
    if (!review?.regra_acionavel) return
    await persistTradeFields({
      atlas_analysis: review.mentor_feedback || trade.atlas_analysis,
      aprendizado: review.regra_acionavel
    })
  }

  const savedAnalysis = trade?.atlas_analysis?.trim()
  const processNote = formatProcessNote(review?.processo_nota)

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
                {review ? 'Nova revisão' : 'Revisar com ATLAS'}
              </>
            )}
          </button>
        ) : null}
      </header>

      {atlasBlocked ? <AtlasByokBanner compact /> : null}

      {!atlasBlocked && !canReview ? (
        <p className="atlas-trade-review__hint" role="status">
          Preencha contexto, execução ou lição para pedir uma revisão do mentor.
        </p>
      ) : null}

      {savedAnalysis && !review ? (
        <div className="atlas-trade-review__saved">
          <h4>Último feedback salvo</h4>
          <div
            className="markdown-content"
            dangerouslySetInnerHTML={{ __html: parseMarkdown(savedAnalysis) }}
          />
        </div>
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

      {review && !isReviewing ? (
        <div className="atlas-trade-review__result">
          {processNote != null ? (
            <div className="atlas-trade-review__score" aria-label={`Nota de processo ${processNote} de 10`}>
              <span className="atlas-trade-review__score-value">{processNote}</span>
              <span className="atlas-trade-review__score-label">/10 processo</span>
            </div>
          ) : null}

          <article className="atlas-trade-review__block">
            <h4>Feedback do mentor</h4>
            <div
              className="markdown-content"
              dangerouslySetInnerHTML={{ __html: parseMarkdown(review.mentor_feedback || '') }}
            />
          </article>

          <article className="atlas-trade-review__block atlas-trade-review__block--coherence">
            <h4>Checagem de coerência</h4>
            <div
              className="markdown-content"
              dangerouslySetInnerHTML={{ __html: parseMarkdown(review.coerencia || '') }}
            />
          </article>

          <article className="atlas-trade-review__block atlas-trade-review__block--rule">
            <h4>
              <Lightbulb size={14} aria-hidden /> Regra acionável
            </h4>
            <div
              className="markdown-content"
              dangerouslySetInnerHTML={{ __html: parseMarkdown(review.regra_acionavel || '') }}
            />
          </article>

          <div className="atlas-trade-review__actions">
            <button
              type="button"
              className="atlas-trade-review__btn atlas-trade-review__btn--primary"
              onClick={handleSaveFeedback}
              disabled={isSaving}
            >
              {isSaving ? <Loader2 size={14} className="spinner" /> : <Save size={14} />}
              Salvar feedback
            </button>
            <button
              type="button"
              className="atlas-trade-review__btn"
              onClick={handleApplyLesson}
              disabled={isSaving || !review.regra_acionavel}
            >
              <Lightbulb size={14} />
              Aplicar regra à lição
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
