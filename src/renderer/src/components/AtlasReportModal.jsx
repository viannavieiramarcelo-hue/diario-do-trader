import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import { X, Sparkles, AlertTriangle, TrendingUp, TrendingDown, Target, Loader2 } from 'lucide-react'
import { useToast } from '../components/Toast'
import { api } from '../services/apiClient'
import './AtlasReportModal.css'

export default function AtlasReportModal({ isOpen, onClose, statsPayload }) {
  const [report, setReport] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const toast = useToast()

  useEffect(() => {
    if (isOpen && !report && !isGenerating) {
      generateReport()
    }
  }, [isOpen])

  const generateReport = async () => {
    setIsGenerating(true)
    try {
      // Remove grandes arrays que estourariam o limite de tokens da API
      const sanitizedPayload = { ...statsPayload }
      delete sanitizedPayload.equityCurve
      delete sanitizedPayload.equityCurveR
      delete sanitizedPayload.streaks
      delete sanitizedPayload.calculateRMultipleForTrade
      delete sanitizedPayload.statsBySetup // if it has too many

      const res = await api.atlas.generateWeeklyReport(sanitizedPayload)
      if (res.success) {
        setReport(res.data)
      } else {
        toast.error('Erro ao gerar relatório do ATLAS')
      }
    } catch (error) {
      toast.error('O ATLAS encontrou um erro. Verifique sua cota da API.')
      console.error(error)
    } finally {
      setIsGenerating(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content atlas-report-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-title-group">
            <Sparkles className="atlas-icon" />
            <h2>Revisão ATLAS</h2>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {isGenerating ? (
            <div className="atlas-loading-state">
              <Loader2 className="spinner" size={40} />
              <h3>Analisando seus dados...</h3>
              <p>
                O ATLAS está processando seu histórico, avaliando o comportamento e preparando um
                plano de ação tático.
              </p>
            </div>
          ) : report ? (
            <div className="report-content">
              <div className="report-header-banner">
                <div
                  className="rating-badge"
                  data-rating={report.rating >= 7 ? 'good' : report.rating >= 5 ? 'warn' : 'bad'}
                >
                  Nota: {report.rating}/10
                </div>
                <h3>{report.title}</h3>
              </div>

              <div className="report-section summary-section">
                <p className="executive-summary">{report.executive_summary}</p>
              </div>

              <div className="report-grid-2">
                <div className="report-section strengths">
                  <h4>
                    <TrendingUp size={16} /> Onde você foi bem
                  </h4>
                  <ul>
                    {report.strengths?.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="report-section weaknesses">
                  <h4>
                    <TrendingDown size={16} /> Onde vacilou
                  </h4>
                  <ul>
                    {report.weaknesses?.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="report-section psych">
                <h4>
                  <AlertTriangle size={16} /> Feedback Psicológico
                </h4>
                <p>{report.psychological_feedback}</p>
              </div>

              <div className="report-section action-plan">
                <h4>
                  <Target size={16} /> Plano de Ação Tático
                </h4>
                <ol>
                  {report.action_plan?.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <div className="atlas-loading-state">
              <p>Falha ao gerar relatório.</p>
              <button className="btn btn-primary" onClick={generateReport}>
                Tentar Novamente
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
  statsPayload: PropTypes.object.isRequired
}
