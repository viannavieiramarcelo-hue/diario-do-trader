import { motion, AnimatePresence } from 'framer-motion'
import PropTypes from 'prop-types'

import TradeFormLeft from './TradeFormLeft'
import TradeFormRight from './TradeFormRight'
import SuccessAnimation from './SuccessAnimation'
import NarrativeInput from './NarrativeInput'
import AtlasPreview from './AtlasPreview'
import CategorizeTradeHintDialog from './CategorizeTradeHintDialog'
import { Sparkles, ClipboardList, ArrowRight, RotateCcw, X } from 'lucide-react'
import './Atlas.css'

import { useTradeModal } from '../hooks/useTradeModal'
import AtlasByokBanner from './AtlasByokBanner'

export default function TradeModal({ isOpen, onClose, onTradeSaved, editData }) {
  const {
    form,
    setForm,
    isSaving,
    isSuccess,
    uploadProgress,
    wizardStage,
    setWizardStage,
    isAnalyzing,
    atlasData,
    setAtlasData,
    narrativaInput,
    setNarrativaInput,
    errors,
    validateField,
    pendingDraft,
    categorizeHint,
    setCategorizeHint,
    formRef,
    isEditImageLoading,
    isAtlasConfigured,
    isCheckingAtlasAccess,
    handleChange,
    handleAssetBlur,
    handleFile,
    handleAnalyzeNarrative,
    handleApplyAtlasData,
    handleSkipToConfirm,
    handleRecoverDraft,
    handleDiscardDraft,
    handleSubmit,
    handleCategorizeFill,
    handleCategorizeSaveAnyway,
    STAGE_NARRATIVE,
    STAGE_CONFIRM,
    formatDraftSavedAt,
    showDraftBanner
  } = useTradeModal({ isOpen, onClose, onTradeSaved, editData })

  const stages = [
    {
      id: STAGE_NARRATIVE,
      label: 'Conte o que aconteceu',
      icon: <Sparkles size={14} />
    },
    {
      id: STAGE_CONFIRM,
      label: 'Confirme os números',
      icon: <ClipboardList size={14} />
    }
  ]

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.form
            ref={formRef}
            className="trade-modal grid-mode"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            initial={{ scale: 0.98, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <AnimatePresence mode="wait">
              {isSuccess ? (
                <SuccessAnimation editData={editData} />
              ) : (
                <div className="trade-modal-container" style={{ position: 'relative' }}>
                  {/* WIZARD STEPPER */}
                  <div
                    className="trade-modal-stepper"
                    role="tablist"
                    aria-label="Etapas do registro"
                  >
                    {stages.map((stage, index) => {
                      const isActive = wizardStage === stage.id
                      const isReachable = index === 0 || wizardStage === STAGE_CONFIRM || !!editData
                      return (
                        <button
                          key={stage.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`stepper-item ${isActive ? 'is-active' : ''} ${isReachable ? '' : 'is-disabled'}`}
                          onClick={() => {
                            if (!isReachable) return
                            setWizardStage(stage.id)
                          }}
                          disabled={!isReachable}
                        >
                          <span className="stepper-index">{index + 1}</span>
                          <span className="stepper-icon">{stage.icon}</span>
                          <span className="stepper-label">{stage.label}</span>
                        </button>
                      )
                    })}
                    <div className="trade-modal-stepper__trailing">
                      {wizardStage === STAGE_NARRATIVE && (
                        <button
                          type="button"
                          className="stepper-skip"
                          onClick={handleSkipToConfirm}
                        >
                          {editData ? 'Voltar aos números' : 'Pular preenchimento direto'}
                          <ArrowRight size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="trade-modal-close"
                        onClick={onClose}
                        disabled={isSaving}
                        aria-label="Fechar"
                        title="Fechar (Esc)"
                      >
                        <X size={18} aria-hidden />
                      </button>
                    </div>
                  </div>

                  {/* BANNER DE RECUPERAÇÃO DE RASCUNHO */}
                  {showDraftBanner && (
                    <div className="trade-draft-banner" role="status">
                      <RotateCcw size={16} />
                      <div className="trade-draft-banner__text">
                        <strong>Rascunho não salvo</strong>
                        <span>
                          Encontramos um trade que você começou em{' '}
                          {formatDraftSavedAt(pendingDraft.savedAt) || 'sessão anterior'}.
                        </span>
                      </div>
                      <div className="trade-draft-banner__actions">
                        <button
                          type="button"
                          className="btn-secundario"
                          onClick={handleDiscardDraft}
                        >
                          Descartar
                        </button>
                        <button type="button" className="btn-primario" onClick={handleRecoverDraft}>
                          Recuperar
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="tab-content">
                    {wizardStage === STAGE_NARRATIVE && (
                      <div className="atlas-tab-wrapper">
                        {!isCheckingAtlasAccess && !isAtlasConfigured && <AtlasByokBanner />}
                        <NarrativeInput
                          narrative={narrativaInput}
                          setNarrative={setNarrativaInput}
                          onAnalyze={handleAnalyzeNarrative}
                          isAnalyzing={isAnalyzing}
                          isEdit={Boolean(editData)}
                          atlasBlocked={!isCheckingAtlasAccess && !isAtlasConfigured}
                        />
                        {atlasData ? (
                          <AtlasPreview
                            analysisData={atlasData}
                            originalForm={form}
                            onApply={handleApplyAtlasData}
                            onCancel={() => setAtlasData(null)}
                          />
                        ) : isAnalyzing ? (
                          <div className="atlas-empty-side is-analyzing" aria-live="polite">
                            <div className="atlas-empty-side__orb" aria-hidden="true">
                              <Sparkles size={22} strokeWidth={1.5} />
                            </div>
                            <p className="atlas-empty-side__analyzing-title">
                              ATLAS lendo sua história…
                            </p>
                            <div className="atlas-empty-side__skeleton" aria-hidden="true">
                              <span style={{ width: '85%' }} />
                              <span style={{ width: '65%' }} />
                              <span style={{ width: '75%' }} />
                            </div>
                          </div>
                        ) : (
                          <div className="atlas-empty-side">
                            <div className="atlas-empty-side__orb" aria-hidden="true">
                              <Sparkles size={22} strokeWidth={1.5} />
                            </div>
                            <div className="atlas-empty-side__title">
                              Pré-visualização do ATLAS
                            </div>
                            <p>
                              Conte sua história à esquerda. O ATLAS vai extrair e organizar tudo
                              para você revisar antes de aplicar.
                            </p>
                            <ul className="atlas-empty-side__list">
                              <li>Setup e modelo Al Brooks</li>
                              <li>Contexto de mercado</li>
                              <li>Estado emocional e disciplina</li>
                              <li>Resumos de contexto, execução e lições</li>
                            </ul>
                            <p className="atlas-empty-side__hint">
                              Se preferir, pule esta etapa e preencha apenas os números.
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {wizardStage === STAGE_CONFIRM && (
                      <div className="modal-layout-container">
                        <TradeFormLeft
                          form={form}
                          handleChange={handleChange}
                          handleAssetBlur={handleAssetBlur}
                          setForm={setForm}
                          errors={errors}
                          onFieldBlur={(name, value) => validateField(name, value, form)}
                        />

                        <TradeFormRight
                          form={form}
                          handleChange={handleChange}
                          handleFile={handleFile}
                          uploadProgress={uploadProgress}
                          isSaving={isSaving}
                          editData={editData}
                          isImagePreviewLoading={isEditImageLoading}
                        />
                      </div>
                    )}
                  </div>
                  <CategorizeTradeHintDialog
                    isOpen={Boolean(categorizeHint)}
                    missingFields={categorizeHint?.missing ?? []}
                    onFill={handleCategorizeFill}
                    onSaveAnyway={handleCategorizeSaveAnyway}
                    onCancel={() => setCategorizeHint(null)}
                  />
                </div>
              )}
            </AnimatePresence>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

TradeModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onTradeSaved: PropTypes.func,
  editData: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    tipo_operacao: PropTypes.string,
    datetime_entrada: PropTypes.string,
    datetime_saida: PropTypes.string,
    preco_entrada: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_saida: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_alvo: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_stop: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    valor_tick: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    qtd_contratos: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    custo_operacional: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    irrf_descontado: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    has_image: PropTypes.oneOfType([PropTypes.bool, PropTypes.number])
  })
}
