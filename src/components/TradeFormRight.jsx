import PropTypes from 'prop-types'
import { Activity, AlertTriangle, ArrowRight, Image, Target } from 'lucide-react'
import MarkdownTextarea from './MarkdownTextarea'
import MediaUploader from './MediaUploader'
import './TradeFormRight.css'

const JOURNAL_FIELDS = [
  {
    key: 'contexto',
    name: 'contexto',
    step: '01',
    tone: 'context',
    label: 'Contexto & Gatilho',
    hint: 'Cenário macro, indicadores e motivo da entrada',
    placeholder: 'Descreva o cenário macro, indicadores e o motivo exato da entrada...',
    Icon: Target,
    rows: 8
  },
  {
    key: 'execucao',
    name: 'execucao',
    step: '02',
    tone: 'execution',
    label: 'Execução & Sentimento',
    hint: 'Como a operação se desenrolou na prática',
    placeholder: 'Sentiu ansiedade? Hesitou? Seguiu o plano à risca?',
    Icon: Activity,
    rows: 8
  },
  {
    key: 'aprendizado',
    name: 'aprendizado',
    step: '03',
    tone: 'lesson',
    label: 'Lição Aprendida',
    hint: 'O que ficou para repetir ou evitar',
    placeholder: 'O que você faria diferente na próxima vez? Qual regra foi reforçada?',
    Icon: AlertTriangle,
    rows: 7
  }
]

function countFilledJournalFields(form) {
  let filled = 0
  if (form.contexto?.trim()) filled += 1
  if (form.execucao?.trim()) filled += 1
  if (form.aprendizado?.trim()) filled += 1
  if (form.path_imagem) filled += 1
  return filled
}

function fieldBadge(value) {
  const length = typeof value === 'string' ? value.trim().length : 0
  if (length === 0) return { text: 'Vazio', tone: 'empty' }
  return { text: `${length} chars`, tone: 'filled' }
}

export default function TradeFormRight({
  form,
  handleChange,
  handleFile,
  uploadProgress,
  isSaving,
  editData,
  isImagePreviewLoading = false
}) {
  const filledCount = countFilledJournalFields(form)
  const totalFields = 4
  const isComplete = filledCount === totalFields

  return (
    <main className="modal-right-panel">
      <header className="journal-header right-panel-header">
        <div className="journal-header__meta">
          <h2 className="journal-header__title">Diário de Trade</h2>
          <p className="journal-header__subtitle">Narrativa, execução e aprendizados</p>
        </div>

        <div className="journal-header__actions">
          <span
            className={`journal-header__progress ${isComplete ? 'is-complete' : ''}`}
            aria-label={`${filledCount} de ${totalFields} blocos preenchidos`}
          >
            {filledCount}/{totalFields}
          </span>
          <div className="action-group">
            <button type="submit" className="btn-primario btn-primario--glass" disabled={isSaving}>
              <span>
                {isSaving ? 'Salvando...' : editData ? 'Salvar Alterações' : 'Registrar Trade'}
              </span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="right-panel-scroll custom-scrollbar">
        <div className="journal-stack">
          {JOURNAL_FIELDS.map((section) => {
            const badge = fieldBadge(form[section.name])
            const Icon = section.Icon

            return (
              <article
                key={section.key}
                className={`journal-card journal-card--${section.tone}`}
                data-atlas-field={section.key}
              >
                <div className="journal-card__head">
                  <div className="journal-card__title-row">
                    <span className="journal-card__icon" aria-hidden>
                      <Icon />
                    </span>
                    <div className="journal-card__titles">
                      <span className="journal-card__label">{section.label}</span>
                      <span className="journal-card__hint">{section.hint}</span>
                    </div>
                  </div>
                  <div className="journal-card__meta">
                    <span className="journal-card__step">{section.step}</span>
                    <span className={`journal-card__badge journal-card__badge--${badge.tone}`}>
                      {badge.text}
                    </span>
                  </div>
                </div>
                <div className="journal-card__body">
                  <MarkdownTextarea
                    name={section.name}
                    value={form[section.name]}
                    onChange={handleChange}
                    placeholder={section.placeholder}
                    rows={section.rows}
                  />
                </div>
              </article>
            )
          })}

          <article className="journal-card journal-card--media" data-atlas-field="path_imagem">
            <div className="journal-card__head">
              <div className="journal-card__title-row">
                <span className="journal-card__icon" aria-hidden>
                  <Image />
                </span>
                <div className="journal-card__titles">
                  <span className="journal-card__label">Evidências Visuais</span>
                  <span className="journal-card__hint">Print do gráfico ou setup da operação</span>
                </div>
              </div>
              <div className="journal-card__meta">
                <span className="journal-card__step">04</span>
                <span
                  className={`journal-card__badge journal-card__badge--${form.path_imagem ? 'filled' : 'empty'}`}
                >
                  {form.path_imagem ? 'Anexado' : 'Vazio'}
                </span>
              </div>
            </div>
            <div className="journal-card__body journal-card__body--media">
              <MediaUploader
                embedded
                form={form}
                handleFile={handleFile}
                uploadProgress={uploadProgress}
                isPreviewLoading={isImagePreviewLoading}
              />
              <p className="journal-card__media-hint">
                Cole (Ctrl+V), arraste ou clique para anexar uma imagem.
              </p>
            </div>
          </article>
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
  isImagePreviewLoading: PropTypes.bool
}
