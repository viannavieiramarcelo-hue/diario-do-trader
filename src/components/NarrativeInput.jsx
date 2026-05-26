import PropTypes from 'prop-types'
import { Sparkles, Loader2, Send, Lock } from 'lucide-react'

export default function NarrativeInput({
  narrative,
  setNarrative,
  onAnalyze,
  isAnalyzing,
  isEdit = false,
  atlasBlocked = false
}) {
  const handleAnalyze = () => {
    if (atlasBlocked || narrative.trim().length <= 10) return
    onAnalyze(narrative)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleAnalyze()
    }
  }

  return (
    <div className="narrative-input-container">
      <div className="narrative-header">
        <div className="title-wrapper">
          <Sparkles size={18} className="atlas-icon" />
          <h3>{isEdit ? 'Completar com Mentor ATLAS' : 'Mentor ATLAS (Registro Assistido)'}</h3>
        </div>
        <p className="narrative-subtitle">
          {isEdit ? (
            <>
              Conte o que aconteceu nesse trade. O ATLAS vai preencher{' '}
              <strong>setup, contexto, execução, aprendizado, emoção</strong> e demais campos
              qualitativos automaticamente.
            </>
          ) : (
            <>
              Escreva livremente sobre o trade. Fale sobre o mercado, seu setup, sua execução e como
              se sentiu. O ATLAS vai extrair e categorizar os dados automaticamente.
            </>
          )}
        </p>
        {isEdit && (
          <div className="narrative-locked-hint" role="status">
            <Lock size={12} />
            <span>
              Números do trade (preço, qtd, hora, direção) <strong>não serão alterados</strong>.
            </span>
          </div>
        )}
      </div>

      <div className="narrative-textarea-wrapper">
        <textarea
          className="narrative-textarea form-textarea"
          placeholder="Ex: Entrei comprado no WIN num setup H2 perto da MME 20. O mercado estava em forte tendência de alta. Execução foi perfeita, sem exitação, mas fiquei ansioso perto do alvo e saí antes..."
          value={narrative}
          onChange={(e) => setNarrative(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isAnalyzing || atlasBlocked}
        />
      </div>

      <div className="narrative-footer">
        <span className="shortcut-hint">Pressione Ctrl + Enter para analisar</span>
        <button
          type="button"
          className="btn-primario"
          onClick={handleAnalyze}
          disabled={narrative.trim().length < 10 || isAnalyzing || atlasBlocked}
        >
          {isAnalyzing ? (
            <>
              <Loader2 size={16} className="spin" />
              <span>Analisando...</span>
            </>
          ) : (
            <>
              <Send size={16} />
              <span>Pedir Análise ATLAS</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

NarrativeInput.propTypes = {
  narrative: PropTypes.string.isRequired,
  setNarrative: PropTypes.func.isRequired,
  onAnalyze: PropTypes.func.isRequired,
  isAnalyzing: PropTypes.bool.isRequired,
  isEdit: PropTypes.bool,
  atlasBlocked: PropTypes.bool
}
