import PropTypes from 'prop-types'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Target,
  X
} from 'lucide-react'
import MarkdownTextarea from './MarkdownTextarea'
import MediaUploader from './MediaUploader'

export default function TradeFormRight({
  form,
  handleChange,
  handleFile,
  uploadProgress,
  isSaving,
  editData,
  isImagePreviewLoading = false,
  onClose
}) {
  return (
    <main className="modal-right-panel">
      {/* Sticky Header */}
      <header className="right-panel-header">
        <div className="modal-title">Diário de Trade</div>

        <div className="action-group">
          <button type="button" className="btn-cancel" onClick={onClose}>
            <X size={16} />
            Cancelar
          </button>
          <button type="submit" className="btn-primario btn-primario--glass" disabled={isSaving}>
            <span>
              {isSaving
                ? 'Salvando...'
                : editData
                  ? 'Salvar Alterações'
                  : 'Registrar Trade'}
            </span>
            <ArrowRight size={16} />
          </button>
        </div>
      </header>

      {/* Scrollable Content */}
      <div className="right-panel-scroll custom-scrollbar">
        <div className="journal-max-width">
          {/* Contexto */}
          <div className="journal-group" data-atlas-field="contexto">
            <div className="journal-label blue">
              <Target /> Contexto & Gatilho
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
          <div className="journal-group" data-atlas-field="execucao">
            <div className="journal-label purple">
              <Activity /> Execução & Sentimento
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
          <div className="journal-group" data-atlas-field="aprendizado">
            <div className="journal-label amber">
              <AlertTriangle /> Lição Aprendida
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
          <MediaUploader
            form={form}
            handleFile={handleFile}
            uploadProgress={uploadProgress}
            isPreviewLoading={isImagePreviewLoading}
          />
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
    path_imagem: PropTypes.string
  }).isRequired,
  handleChange: PropTypes.func.isRequired,
  handleFile: PropTypes.func.isRequired,
  uploadProgress: PropTypes.shape({
    imagem: PropTypes.number
  }).isRequired,
  isSaving: PropTypes.bool.isRequired,
  editData: PropTypes.object,
  isImagePreviewLoading: PropTypes.bool,
  onClose: PropTypes.func.isRequired
}
