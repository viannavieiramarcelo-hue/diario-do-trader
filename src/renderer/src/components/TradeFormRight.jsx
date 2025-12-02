import PropTypes from 'prop-types'
import * as Icons from './Icons'
import MarkdownTextarea from './MarkdownTextarea'
import MediaUploader from './MediaUploader'

export default function TradeFormRight({
  form,
  handleChange,
  handleFile,
  uploadProgress,
  validationError,
  isSaving,
  editData,
  onClose
}) {
  return (
    <main className="modal-right-panel">
      {/* Sticky Header */}
      <header className="right-panel-header">
        <div className="modal-title">Diário de Trade</div>
        {validationError && <div className="validation-error-box">{validationError}</div>}

        <div className="action-group">
          <button type="button" className="btn-cancel" onClick={onClose}>
            <Icons.X size={16} />
            Cancelar
          </button>
          <button type="submit" className="btn-save" disabled={isSaving}>
            <span>
              {isSaving ? 'Salvando...' : editData ? 'Salvar Alterações' : 'Registrar Trade'}
            </span>
            <Icons.ArrowRight size={16} className="btn-save-arrow" />
          </button>
        </div>
      </header>

      {/* Scrollable Content */}
      <div className="right-panel-scroll custom-scrollbar">
        <div className="journal-max-width">
          {/* Contexto */}
          <div className="journal-group">
            <div className="journal-label blue">
              <Icons.Target /> Contexto & Gatilho
            </div>
            <MarkdownTextarea
              name="contexto"
              value={form.contexto}
              onChange={handleChange}
              placeholder="Descreva o cenário macro, indicadores e o motivo exato da entrada..."
              rows={10}
            />
          </div>

          {/* Execução */}
          <div className="journal-group">
            <div className="journal-label purple" style={{ color: '#a855f7' }}>
              <Icons.Activity /> Execução & Sentimento
            </div>
            <MarkdownTextarea
              name="execucao"
              value={form.execucao}
              onChange={handleChange}
              placeholder="Sentiu ansiedade? Hesitou? Seguiu o plano à risca?"
              rows={10}
            />
          </div>

          {/* Aprendizado (Highlighted) */}
          <div className="journal-group">
            <div className="journal-label amber">
              <Icons.AlertTriangle /> Lição Aprendida
            </div>
            <MarkdownTextarea
              name="aprendizado"
              value={form.aprendizado}
              onChange={handleChange}
              placeholder="O que você faria diferente na próxima vez? Qual regra foi reforçada?"
              rows={10}
            />
          </div>

          {/* Mídia */}
          <MediaUploader form={form} handleFile={handleFile} uploadProgress={uploadProgress} />
        </div>
      </div>
    </main>
  )
}

TradeFormRight.propTypes = {
  form: PropTypes.shape({
    contexto: PropTypes.string,
    execucao: PropTypes.string,
    aprendizado: PropTypes.string,
    path_imagem: PropTypes.string,
    path_video: PropTypes.string
  }).isRequired,
  handleChange: PropTypes.func.isRequired,
  handleFile: PropTypes.func.isRequired,
  uploadProgress: PropTypes.shape({
    imagem: PropTypes.number,
    video: PropTypes.number
  }).isRequired,
  validationError: PropTypes.string,
  isSaving: PropTypes.bool.isRequired,
  editData: PropTypes.object,
  onClose: PropTypes.func.isRequired
}
