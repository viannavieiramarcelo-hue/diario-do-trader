import { useState, useEffect, useCallback, useRef } from 'react'
import PropTypes from 'prop-types'
import {
  X,
  Sparkles,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Target,
  Brain,
  BarChart3,
  RotateCcw,
  History,
  FileDown,
  Trash2,
  ArrowLeft
} from 'lucide-react'
import { useToast } from '../components/Toast'
import { useAtlas } from '../hooks/useAtlas'
import { useAtlasAccess } from '../hooks/useAtlasAccess'
import { getAtlasErrorToastMessage } from '../utils/atlasErrors'
import { printAtlasReport } from '../utils/atlasReportPdf'
import {
  listAtlasReports,
  saveAtlasReport,
  deleteAtlasReport
} from '../services/atlasReportHistoryService'
import {
  createReportEntry,
  summarizeReportsForAtlasMemory
} from '@shared/atlas/reportHistory.js'
import AtlasByokBanner from './AtlasByokBanner'
import './AtlasReportModal.css'

const LOADING_STEPS = [
  { icon: BarChart3, label: 'Coletando métricas da janela ativa' },
  { icon: Brain, label: 'Analisando padrões comportamentais' },
  { icon: Target, label: 'Montando plano de ação tático' }
]

function getRatingTone(rating) {
  if (rating >= 7) return 'good'
  if (rating >= 5) return 'warn'
  return 'bad'
}

function formatEntryDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function AtlasReportLoading({ activeStep }) {
  return (
    <div className="atlas-report-loading" role="status" aria-live="polite" aria-busy="true">
      <div className="atlas-report-loading__orbit" aria-hidden="true">
        <span className="atlas-report-loading__ring" />
        <span className="atlas-report-loading__core">
          <Sparkles size={28} strokeWidth={1.75} />
        </span>
      </div>

      <h3 className="atlas-report-loading__title">Gerando revisão ATLAS</h3>
      <p className="atlas-report-loading__subtitle">
        Processando histórico, comportamento e consistência do recorte atual.
      </p>

      <ol className="atlas-report-loading__steps">
        {LOADING_STEPS.map((step, index) => {
          const Icon = step.icon
          const state =
            index < activeStep ? 'done' : index === activeStep ? 'active' : 'pending'
          return (
            <li key={step.label} className={`atlas-report-loading__step atlas-report-loading__step--${state}`}>
              <span className="atlas-report-loading__step-icon" aria-hidden="true">
                <Icon size={14} strokeWidth={1.75} />
              </span>
              <span>{step.label}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

AtlasReportLoading.propTypes = {
  activeStep: PropTypes.number.isRequired
}

export default function AtlasReportModal({
  isOpen,
  onClose,
  statsPayload,
  windowLabel = '',
  windowShortLabel = ''
}) {
  const [current, setCurrent] = useState(null)
  const [history, setHistory] = useState([])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [view, setView] = useState('report')
  const [isGenerating, setIsGenerating] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const autoGenTriedRef = useRef(false)
  const toast = useToast()
  const { generateWeeklyReport } = useAtlas()
  const { isAtlasConfigured, isCheckingAtlasAccess } = useAtlasAccess()
  const atlasBlocked = !isCheckingAtlasAccess && !isAtlasConfigured

  const resolveWindowLabel = useCallback(() => {
    const long = typeof windowLabel === 'string' ? windowLabel.trim() : ''
    const short = typeof windowShortLabel === 'string' ? windowShortLabel.trim() : ''
    return long || short || 'Recorte atual'
  }, [windowLabel, windowShortLabel])

  const resolveWindowShortLabel = useCallback(() => {
    const short = typeof windowShortLabel === 'string' ? windowShortLabel.trim() : ''
    const long = typeof windowLabel === 'string' ? windowLabel.trim() : ''
    return short || long || null
  }, [windowLabel, windowShortLabel])

  const generateReport = useCallback(async () => {
    if (atlasBlocked) return

    setIsGenerating(true)
    setHasError(false)
    setView('report')
    try {
      const previousReports = summarizeReportsForAtlasMemory(history)
      const res = await generateWeeklyReport(statsPayload, {
        windowLabel: resolveWindowLabel(),
        previousReports
      })
      if (!res.success) {
        setHasError(true)
        toast.error(getAtlasErrorToastMessage(res.message))
        return
      }

      const meta = {
        totalTrades: statsPayload?.totalTrades,
        windowLabel: resolveWindowShortLabel()
      }
      const saveRes = await saveAtlasReport(res.data, meta)
      if (saveRes.success) {
        setCurrent(saveRes.data.entry)
        setHistory(saveRes.data.history)
      } else {
        // Exibe mesmo sem persistir — o usuário não perde a revisão gerada.
        setCurrent(createReportEntry(res.data, meta))
        toast.warning('Revisão gerada, mas não foi possível salvá-la no histórico.', 6000)
      }
    } catch (error) {
      setHasError(true)
      toast.error(getAtlasErrorToastMessage(error?.message))
      console.error(error)
    } finally {
      setIsGenerating(false)
    }
  }, [
    atlasBlocked,
    generateWeeklyReport,
    history,
    resolveWindowLabel,
    resolveWindowShortLabel,
    statsPayload,
    toast
  ])

  // Carrega o histórico ao abrir; a revisão mais recente vira o conteúdo inicial.
  useEffect(() => {
    if (!isOpen || historyLoaded) return undefined

    let cancelled = false
    ;(async () => {
      const res = await listAtlasReports()
      if (cancelled) return
      if (!res.success && res.message) {
        toast.error(`Histórico de revisões indisponível: ${res.message}`, 6000)
      }
      setHistory(res.data)
      if (res.data.length > 0) {
        setCurrent(res.data[0])
      }
      setHistoryLoaded(true)
    })()

    return () => {
      cancelled = true
    }
  }, [isOpen, historyLoaded, toast])

  // Sem revisão salva → gera automaticamente (uma vez por abertura do app).
  useEffect(() => {
    if (
      isOpen &&
      historyLoaded &&
      history.length === 0 &&
      !current &&
      !isGenerating &&
      !hasError &&
      !autoGenTriedRef.current &&
      !isCheckingAtlasAccess &&
      isAtlasConfigured
    ) {
      autoGenTriedRef.current = true
      void generateReport()
    }
  }, [
    isOpen,
    historyLoaded,
    history.length,
    current,
    isGenerating,
    hasError,
    isCheckingAtlasAccess,
    isAtlasConfigured,
    generateReport
  ])

  useEffect(() => {
    if (!isOpen) {
      setView('report')
      setHasError(false)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isGenerating) {
      setLoadingStep(0)
      return undefined
    }

    const interval = setInterval(() => {
      setLoadingStep((prev) => Math.min(prev + 1, LOADING_STEPS.length - 1))
    }, 2200)

    return () => clearInterval(interval)
  }, [isGenerating])

  useEffect(() => {
    if (!isOpen) return undefined

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isGenerating) onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isGenerating, onClose])

  const handleExportPdf = useCallback(() => {
    if (!current?.report) return
    const opened = printAtlasReport(current.report, {
      generatedAt: current.generated_at,
      totalTrades: current.total_trades,
      windowLabel: current.window_label
    })
    if (!opened) {
      toast.error('O navegador bloqueou a janela de impressão. Libere pop-ups para exportar.')
    }
  }, [current, toast])

  const handleOpenEntry = useCallback((entry) => {
    setCurrent(entry)
    setView('report')
  }, [])

  const handleDeleteEntry = useCallback(
    async (id) => {
      const res = await deleteAtlasReport(id)
      if (!res.success) {
        toast.error(res.message || 'Não foi possível excluir a revisão.')
        return
      }
      setHistory(res.data)
      if (current?.id === id) {
        setCurrent(res.data[0] ?? null)
      }
      if (res.data.length === 0) {
        setView('report')
      }
      toast.success('Revisão removida do histórico.')
    },
    [current?.id, toast]
  )

  if (!isOpen) return null

  const report = current?.report ?? null
  const ratingTone = report ? getRatingTone(report.rating) : null
  const showHistoryView = view === 'history' && !isGenerating

  return (
    <div className="atlas-report-overlay" onClick={isGenerating ? undefined : onClose}>
      <div
        className="atlas-report-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="atlas-report-title"
        aria-busy={isGenerating}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="atlas-report-modal__accent" aria-hidden="true" />

        <header className="atlas-report-modal__header">
          <div className="atlas-report-modal__brand">
            <span className="atlas-report-modal__icon" aria-hidden="true">
              <Sparkles size={20} strokeWidth={1.75} />
            </span>
            <div>
              <h2 id="atlas-report-title">Revisão ATLAS</h2>
              <p className="atlas-report-modal__subtitle">Inteligência sobre sua performance</p>
            </div>
          </div>

          <div className="atlas-report-modal__actions">
            {!isGenerating && report && view === 'report' ? (
              <button
                type="button"
                className="atlas-report-modal__action"
                onClick={handleExportPdf}
                title="Exportar esta revisão em PDF (via impressão do navegador)"
              >
                <FileDown size={14} aria-hidden="true" />
                <span>PDF</span>
              </button>
            ) : null}

            {!isGenerating && history.length > 0 ? (
              <button
                type="button"
                className={`atlas-report-modal__action ${showHistoryView ? 'is-active' : ''}`}
                onClick={() => setView(showHistoryView ? 'report' : 'history')}
                title="Revisões salvas anteriormente"
              >
                <History size={14} aria-hidden="true" />
                <span>Histórico ({history.length})</span>
              </button>
            ) : null}

            {!isGenerating && !atlasBlocked && historyLoaded && (report || hasError) ? (
              <button
                type="button"
                className="atlas-report-modal__action atlas-report-modal__action--primary"
                onClick={() => void generateReport()}
                title="Gerar uma nova revisão com os dados do recorte atual"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Nova revisão</span>
              </button>
            ) : null}

            <button
              type="button"
              className="atlas-report-modal__close"
              onClick={onClose}
              disabled={isGenerating}
              aria-label="Fechar revisão ATLAS"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="atlas-report-modal__body">
          {!historyLoaded ? (
            <div className="atlas-report-boot" role="status" aria-label="Carregando histórico">
              <span className="atlas-report-boot__ring" aria-hidden="true" />
            </div>
          ) : isGenerating ? (
            <AtlasReportLoading activeStep={loadingStep} />
          ) : showHistoryView ? (
            <div className="atlas-report-history">
              <button
                type="button"
                className="atlas-report-history__back"
                onClick={() => setView('report')}
              >
                <ArrowLeft size={14} aria-hidden="true" /> Voltar à revisão
              </button>
              <ul className="atlas-report-history__list">
                {history.map((entry) => {
                  const tone = getRatingTone(entry.report.rating)
                  const isCurrent = entry.id === current?.id
                  return (
                    <li key={entry.id}>
                      <div
                        className={`atlas-report-history__item ${isCurrent ? 'is-current' : ''}`}
                      >
                        <button
                          type="button"
                          className="atlas-report-history__open"
                          onClick={() => handleOpenEntry(entry)}
                          title="Abrir esta revisão"
                        >
                          <span
                            className={`atlas-report-history__rating atlas-report-history__rating--${tone}`}
                          >
                            {entry.report.rating}/10
                          </span>
                          <span className="atlas-report-history__info">
                            <span className="atlas-report-history__title">
                              {entry.report.title}
                            </span>
                            <span className="atlas-report-history__meta">
                              {formatEntryDate(entry.generated_at)}
                              {entry.window_label ? ` · ${entry.window_label}` : ''}
                              {Number.isFinite(entry.total_trades)
                                ? ` · ${entry.total_trades} trade${entry.total_trades === 1 ? '' : 's'}`
                                : ''}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className="atlas-report-history__delete"
                          onClick={() => void handleDeleteEntry(entry.id)}
                          aria-label="Excluir revisão do histórico"
                          title="Excluir revisão do histórico"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : report ? (
            <div className="atlas-report-content">
              {atlasBlocked ? (
                <div className="atlas-report-blocked">
                  <AtlasByokBanner />
                </div>
              ) : null}

              <p className="atlas-report-saved-line">
                Gerada em <strong>{formatEntryDate(current.generated_at)}</strong>
                {current.window_label ? ` · ${current.window_label}` : ''}
                {Number.isFinite(current.total_trades)
                  ? ` · ${current.total_trades} trade${current.total_trades === 1 ? '' : 's'} analisados`
                  : ''}{' '}
                · salva na memória do ATLAS
              </p>

              <section className="atlas-report-hero" data-rating={ratingTone}>
                <div className="atlas-report-hero__score" aria-label={`Nota ${report.rating} de 10`}>
                  <span className="atlas-report-hero__score-value">{report.rating}</span>
                  <span className="atlas-report-hero__score-max">/10</span>
                </div>
                <div className="atlas-report-hero__copy">
                  <span className="atlas-report-hero__label">Resumo da revisão</span>
                  <h3>{report.title}</h3>
                </div>
              </section>

              <section className="atlas-report-panel atlas-report-panel--summary">
                <p className="atlas-report-summary">{report.executive_summary}</p>
              </section>

              <div className="atlas-report-grid">
                <section className="atlas-report-panel atlas-report-panel--strengths">
                  <h4>
                    <TrendingUp size={16} aria-hidden="true" /> Onde você foi bem
                  </h4>
                  <ul>
                    {report.strengths?.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </section>
                <section className="atlas-report-panel atlas-report-panel--weaknesses">
                  <h4>
                    <TrendingDown size={16} aria-hidden="true" /> Onde vacilou
                  </h4>
                  <ul>
                    {report.weaknesses?.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </section>
              </div>

              <section className="atlas-report-panel atlas-report-panel--psych">
                <h4>
                  <AlertTriangle size={16} aria-hidden="true" /> Feedback psicológico
                </h4>
                <p>{report.psychological_feedback}</p>
              </section>

              <section className="atlas-report-panel atlas-report-panel--actions">
                <h4>
                  <Target size={16} aria-hidden="true" /> Plano de ação tático
                </h4>
                <ol>
                  {report.action_plan?.map((step, i) => (
                    <li key={i}>
                      <span className="atlas-report-action-index" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          ) : atlasBlocked ? (
            <div className="atlas-report-blocked">
              <AtlasByokBanner />
            </div>
          ) : hasError ? (
            <div className="atlas-report-error" role="alert">
              <div className="atlas-report-error__icon" aria-hidden="true">
                <AlertTriangle size={22} />
              </div>
              <h3>Não foi possível gerar a revisão</h3>
              <p>Verifique sua chave ATLAS ou tente novamente em instantes.</p>
              <button type="button" className="atlas-report-error__retry" onClick={() => void generateReport()}>
                <RotateCcw size={14} aria-hidden="true" /> Tentar novamente
              </button>
            </div>
          ) : (
            <div className="atlas-report-error">
              <div className="atlas-report-error__icon atlas-report-error__icon--neutral" aria-hidden="true">
                <Sparkles size={22} />
              </div>
              <h3>Nenhuma revisão salva</h3>
              <p>Gere uma revisão para receber a análise do ATLAS sobre o recorte atual.</p>
              <button type="button" className="atlas-report-error__retry" onClick={() => void generateReport()}>
                <Sparkles size={14} aria-hidden="true" /> Gerar revisão
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

AtlasReportModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  statsPayload: PropTypes.object.isRequired,
  windowLabel: PropTypes.string,
  windowShortLabel: PropTypes.string
}
