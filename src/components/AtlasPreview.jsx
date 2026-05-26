import PropTypes from 'prop-types'
import { Check, X, AlertTriangle, ArrowRight } from 'lucide-react'

export default function AtlasPreview({ analysisData, originalForm, onApply, onCancel }) {
  if (!analysisData) return null

  const renderFieldDiff = (label, fieldKey, atlasValue) => {
    let originalValue = originalForm[fieldKey]
    let formattedAtlas = atlasValue
    let formattedOriginal = originalValue

    if (fieldKey === 'seguiu_plano') {
      if (originalValue === 1) formattedOriginal = 'Sim'
      else if (originalValue === 0) formattedOriginal = 'Não'
      else formattedOriginal = ''

      if (atlasValue !== undefined && atlasValue !== null) {
        formattedAtlas =
          String(atlasValue).toLowerCase() === 'true' || atlasValue === 1 ? 'Sim' : 'Não'
      } else {
        formattedAtlas = ''
      }
    }

    // Helper para mostrar as mudanças que o ATLAS propõe
    const getDiffStatus = () => {
      if (!formattedOriginal && !formattedAtlas) return { changed: false, class: 'diff-kept' }
      if (!formattedOriginal) return { changed: true, label: 'Novo', class: 'diff-new' }
      if (String(formattedOriginal) !== String(formattedAtlas))
        return { changed: true, label: 'Modificado', class: 'diff-changed' }
      return { changed: false, label: 'Mantido', class: 'diff-kept' }
    }

    const status = getDiffStatus()

    return (
      <div className="diff-row">
        <div className="diff-label">{label}</div>
        <div className="diff-values">
          {status.changed && formattedOriginal ? (
            <>
              <span className="diff-old">{formattedOriginal}</span>
              <ArrowRight size={14} className="diff-arrow" />
              <span className={`diff-val ${status.class}`}>{formattedAtlas}</span>
            </>
          ) : (
            <span className={`diff-val ${status.class}`}>{formattedAtlas || '---'}</span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="atlas-preview-container">
      <div className="preview-header">
        <h3>Pré-visualização do ATLAS</h3>
        <span className="badge-preview">Rascunho</span>
      </div>

      <div className="preview-content">
        <div className="atlas-feedback-box">
          <h4>Feedback do Mentor</h4>
          <p>{analysisData.atlas_analysis}</p>
        </div>

        <div className="diff-table">
          {renderFieldDiff('Direção', 'tipo_operacao', analysisData.direcao)}
          {renderFieldDiff('Setup', 'setup', analysisData.setup)}
          {renderFieldDiff('Modelo Al Brooks', 'modelo_al_brooks', analysisData.modelo_al_brooks)}
          {renderFieldDiff('Contexto (Campo)', 'contexto_mercado', analysisData.contexto_mercado)}
          {renderFieldDiff('Estado Emocional', 'estado_emocional', analysisData.estado_emocional)}
          {renderFieldDiff('Nota Execução', 'nota_execucao', analysisData.nota_execucao)}
          {renderFieldDiff('Seguiu o Plano?', 'seguiu_plano', analysisData.seguiu_plano)}

          <div
            className="diff-row"
            style={{
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '8px',
              borderTop: '1px solid var(--cor-borda)',
              paddingTop: '12px',
              marginTop: '12px'
            }}
          >
            <div className="diff-label" style={{ fontWeight: '600' }}>
              Resumo: Contexto
            </div>
            <div className="diff-val diff-new" style={{ whiteSpace: 'normal', width: '100%' }}>
              {analysisData.contexto_texto || '---'}
            </div>
          </div>

          <div
            className="diff-row"
            style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}
          >
            <div className="diff-label" style={{ fontWeight: '600' }}>
              Resumo: Execução
            </div>
            <div className="diff-val diff-new" style={{ whiteSpace: 'normal', width: '100%' }}>
              {analysisData.execucao_texto || '---'}
            </div>
          </div>

          <div
            className="diff-row"
            style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}
          >
            <div className="diff-label" style={{ fontWeight: '600' }}>
              Resumo: Lições
            </div>
            <div className="diff-val diff-new" style={{ whiteSpace: 'normal', width: '100%' }}>
              {analysisData.aprendizado_texto || '---'}
            </div>
          </div>
        </div>

        <div className="preview-warning">
          <AlertTriangle size={14} />
          <span>
            Revise os dados antes de aplicar. O texto original será salvo em "Narrativa Bruta".
          </span>
        </div>
      </div>

      <div className="preview-actions">
        <button type="button" className="btn-secundario" onClick={onCancel}>
          <X size={16} />
          Descartar
        </button>
        <button type="button" className="btn-success" onClick={() => onApply(analysisData)}>
          <Check size={16} />
          Aplicar e Preencher Formulário
        </button>
      </div>
    </div>
  )
}

AtlasPreview.propTypes = {
  analysisData: PropTypes.object,
  originalForm: PropTypes.object.isRequired,
  onApply: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired
}
