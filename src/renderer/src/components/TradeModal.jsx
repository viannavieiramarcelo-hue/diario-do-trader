import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import PropTypes from 'prop-types'
import {
  toSafeNumber,
  getCurrentDateTimeISO,
  formatToDateTimeInput,
  formatToDatabase,
  DEFAULT_TRADE_VALUES,
  MAX_IMAGE_SIZE,
  MAX_VIDEO_SIZE,
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_VIDEO_TYPES,
  VALIDATION_MESSAGES,
  logger
} from '../utils'
import MarkdownTextarea from './MarkdownTextarea'
import { useToast } from './Toast'

// Ícones SVG inline para o novo layout
import Icons from './Icons'

const ASSET_TYPE_OPTIONS = [
  { value: 'Ação', label: 'Ação' },
  { value: 'Futuro', label: 'Futuro' },
  { value: 'Opção', label: 'Opção' },
  { value: 'Forex', label: 'Forex' },
  { value: 'Cripto', label: 'Cripto' }
]

const getPreview = (path) => {
  if (!path) return null
  if (path.startsWith('data:')) return path
  return `local-media://${path.replace(/\\/g, '/')}`
}

export default function TradeModal({ isOpen, onClose, onTradeSaved, editData }) {
  const toast = useToast()
  const [form, setForm] = useState(DEFAULT_TRADE_VALUES)
  const [isSaving, setIsSaving] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [validationError, setValidationError] = useState('')
  const [uploadProgress, setUploadProgress] = useState({ imagem: 0, video: 0 })

  useEffect(() => {
    if (isOpen) {
      if (editData) {
        setForm({
          ...DEFAULT_TRADE_VALUES,
          ...editData,
          tipo_operacao:
            editData.tipo_operacao === 'COMPRA'
              ? 'Compra'
              : editData.tipo_operacao === 'VENDA'
                ? 'Venda'
                : editData.tipo_operacao,
          datetime_entrada: formatToDateTimeInput(editData.datetime_entrada),
          datetime_saida: formatToDateTimeInput(editData.datetime_saida),
          preco_entrada: editData.preco_entrada || '',
          preco_saida: editData.preco_saida || '',
          preco_alvo: editData.preco_alvo || '',
          preco_stop: editData.preco_stop || '',
          valor_tick: editData.valor_tick || '',
          qtd_contratos: editData.qtd_contratos || '',
          custo_operacional: editData.custo_operacional || '',
          irrf_descontado: editData.irrf_descontado || ''
        })
      } else {
        setForm({
          ...DEFAULT_TRADE_VALUES,
          ...editData, // Keep this to ensure any passed defaults are respected if needed, though usually editData is null here
          datetime_entrada: getCurrentDateTimeISO(),
          tipo_ativo: 'Futuro',
          tipo_operacao: 'Compra'
        })
      }
    }
  }, [isOpen, editData])

  // if (!isOpen) return null // Removido para usar AnimatePresence

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))

    // Limpa erro de validação quando usuário começar a digitar
    if (validationError) setValidationError('')
  }

  const handleAssetBlur = (e) => {
    const val = e.target.value.toUpperCase()
    if (val.startsWith('WDO')) {
      setForm((prev) => ({ ...prev, ativo: 'WDOFUT', valor_tick: '10' }))
    } else if (val.startsWith('WIN')) {
      setForm((prev) => ({ ...prev, ativo: 'WINFUT', valor_tick: '0.20' }))
    }
  }

  const handleFile = (e, field) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validação de Tamanho e Tipo
      if (field === 'path_imagem') {
        if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
          toast.error(VALIDATION_MESSAGES.invalidImageFormat)
          return
        }
        if (file.size > MAX_IMAGE_SIZE) {
          toast.error(VALIDATION_MESSAGES.imageTooLarge)
          return
        }
      } else if (field === 'path_video') {
        if (!ACCEPTED_VIDEO_TYPES.includes(file.type)) {
          toast.error(VALIDATION_MESSAGES.invalidVideoFormat)
          return
        }
        if (file.size > MAX_VIDEO_SIZE) {
          toast.error(VALIDATION_MESSAGES.videoTooLarge)
          return
        }
      }

      const reader = new FileReader()

      reader.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const percentLoaded = Math.round((ev.loaded / ev.total) * 100)
          setUploadProgress((prev) => ({
            ...prev,
            [field === 'path_imagem' ? 'imagem' : 'video']: percentLoaded
          }))
        }
      }

      reader.onload = (ev) => {
        setForm((prev) => ({ ...prev, [field]: ev.target.result }))
        setUploadProgress((prev) => ({
          ...prev,
          [field === 'path_imagem' ? 'imagem' : 'video']: 100
        }))
        // Reset progress after a short delay
        setTimeout(() => {
          setUploadProgress((prev) => ({
            ...prev,
            [field === 'path_imagem' ? 'imagem' : 'video']: 0
          }))
        }, 1000)
      }

      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Backend possui validação completa e robusta
    // Não precisamos duplicar validação aqui
    setValidationError('') // Limpa erros anteriores
    setIsSaving(true)
    try {
      const payload = {
        ...form,
        ativo: form.ativo.toUpperCase(),
        setup: form.setup?.toUpperCase(),
        datetime_entrada: formatToDatabase(form.datetime_entrada),
        datetime_saida: formatToDatabase(form.datetime_saida),
        valor_tick: toSafeNumber(form.valor_tick),
        qtd_contratos: toSafeNumber(form.qtd_contratos),
        preco_entrada: toSafeNumber(form.preco_entrada),
        preco_saida: form.preco_saida ? toSafeNumber(form.preco_saida) : null,
        preco_alvo: form.preco_alvo ? toSafeNumber(form.preco_alvo) : null,
        preco_stop: form.preco_stop ? toSafeNumber(form.preco_stop) : null,
        custo_operacional: toSafeNumber(form.custo_operacional),
        irrf_descontado: toSafeNumber(form.irrf_descontado)
      }

      if (editData?.id) payload.id = editData.id
      const apiFunc = editData ? window.api.updateTrade : window.api.addTrade
      const res = await apiFunc(payload)

      if (res.success) {
        setIsSuccess(true)
        setTimeout(() => {
          setIsSuccess(false)
          setIsSaving(false)
          if (onTradeSaved) {
            onTradeSaved()
          } else {
            onClose()
          }
        }, 1500)
      } else {
        const errorMsg = res.errors
          ? `${res.message || 'Falha ao salvar'}: ${JSON.stringify(res.errors)}`
          : res.message || 'Falha ao salvar'
        setValidationError(errorMsg)
        toast.error(errorMsg)
        setIsSaving(false)
      }
    } catch (error) {
      logger.error('Erro ao salvar:', error)
      const msg = error.message || 'Erro desconhecido ao salvar'
      setValidationError(msg)
      toast.error(msg)
      setIsSaving(false)
    }
  }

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
            className="trade-modal grid-mode"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <AnimatePresence mode="wait">
              {isSuccess ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="success-animation-container"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    minHeight: '400px'
                  }}
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 10, delay: 0.1 }}
                  >
                    <div
                      style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--cor-success)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '24px',
                        boxShadow: '0 0 20px rgba(34, 197, 94, 0.4)'
                      }}
                    >
                      <svg
                        width="40"
                        height="40"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="white"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <motion.path
                          d="M20 6L9 17l-5-5"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.5, delay: 0.2 }}
                        />
                      </svg>
                    </div>
                  </motion.div>
                  <motion.h2
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    style={{ color: 'var(--cor-texto)', marginBottom: '8px' }}
                  >
                    Sucesso!
                  </motion.h2>
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    style={{ color: 'var(--cor-texto-secundario)' }}
                  >
                    {editData ? 'Trade atualizado corretamente.' : 'Trade salvo corretamente.'}
                  </motion.p>
                </motion.div>
              ) : (
                <div className="modal-layout-container">
                  {/* ================= LEFT PANEL: DADOS TÉCNICOS ================= */}
                  <aside className="modal-left-panel">
                    <div className="left-panel-scroll custom-scrollbar">
                      {/* 1. Header & Ativo */}
                      <div>
                        <div className="section-header" style={{ marginBottom: '12px' }}>
                          <Icons.Activity /> Dados da Operação
                        </div>

                        <div className="input-hero-wrapper">
                          <input
                            className="input-hero"
                            name="ativo"
                            value={form.ativo}
                            onChange={handleChange}
                            onBlur={handleAssetBlur}
                            placeholder="ATIVO"
                            maxLength={10}
                            autoFocus
                          />
                        </div>

                        <div className="direction-toggles">
                          <button
                            type="button"
                            className={`toggle-btn compra ${form.tipo_operacao === 'Compra' ? 'active' : ''}`}
                            onClick={() =>
                              setForm((prev) => ({ ...prev, tipo_operacao: 'Compra' }))
                            }
                          >
                            <Icons.TrendingUp /> Compra
                          </button>
                          <button
                            type="button"
                            className={`toggle-btn venda ${form.tipo_operacao === 'Venda' ? 'active' : ''}`}
                            onClick={() => setForm((prev) => ({ ...prev, tipo_operacao: 'Venda' }))}
                          >
                            <Icons.TrendingDown /> Venda
                          </button>
                        </div>
                      </div>

                      {/* 2. Configuração */}
                      <div className="panel-section">
                        <div className="section-header">
                          <Icons.Layers /> Configuração
                        </div>
                        <div className="grid-3">
                          <div className="input-box">
                            <label>Tipo</label>
                            <select
                              name="tipo_ativo"
                              value={form.tipo_ativo}
                              onChange={handleChange}
                            >
                              {ASSET_TYPE_OPTIONS.map((t) => (
                                <option key={t.value} value={t.value}>
                                  {t.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="input-box">
                            <label>Timeframe</label>
                            <input
                              name="tempo_grafico"
                              value={form.tempo_grafico}
                              onChange={handleChange}
                              placeholder="5m"
                              maxLength={8}
                            />
                          </div>
                          <div className="input-box">
                            <label>Valor do Tick</label>
                            <input
                              type="number"
                              step="0.01"
                              name="valor_tick"
                              value={form.valor_tick}
                              onChange={handleChange}
                              placeholder="0.20"
                            />
                          </div>
                        </div>
                        <div className="input-box border-blue">
                          <label>Setup / Estratégia</label>
                          <input
                            name="setup"
                            value={form.setup}
                            onChange={handleChange}
                            placeholder="Ex: Pullback na Média"
                            maxLength={80}
                          />
                        </div>
                      </div>

                      {/* 3. Timing */}
                      <div className="panel-section">
                        <div className="section-header">
                          <Icons.Clock /> Timing
                        </div>
                        <div className="input-box border-blue">
                          <label style={{ color: 'var(--cor-primaria)' }}>
                            Entrada (Data/Hora)
                          </label>
                          <input
                            type="datetime-local"
                            name="datetime_entrada"
                            value={form.datetime_entrada}
                            onChange={handleChange}
                          />
                        </div>
                        <div className="input-box">
                          <label>Saída (Data/Hora)</label>
                          <input
                            type="datetime-local"
                            name="datetime_saida"
                            value={form.datetime_saida}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      {/* 4. Execução */}
                      <div className="panel-section">
                        <div className="section-header">
                          <Icons.DollarSign /> Execução & Financeiro
                        </div>
                        <div className="grid-2" style={{ marginBottom: '4px' }}>
                          <div className="input-box">
                            <label>Quantidade</label>
                            <input
                              type="number"
                              name="qtd_contratos"
                              value={form.qtd_contratos}
                              onChange={handleChange}
                              placeholder="1"
                            />
                          </div>
                        </div>
                        <div className="grid-2">
                          <div className="input-box border-blue">
                            <label>Pr. Entrada</label>
                            <input
                              type="number"
                              step="0.01"
                              name="preco_entrada"
                              value={form.preco_entrada}
                              onChange={handleChange}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="input-box">
                            <label>Pr. Saída</label>
                            <input
                              type="number"
                              step="0.01"
                              name="preco_saida"
                              value={form.preco_saida}
                              onChange={handleChange}
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                        <div className="grid-2">
                          <div className="input-box">
                            <label>Custos</label>
                            <input
                              type="number"
                              step="0.01"
                              name="custo_operacional"
                              value={form.custo_operacional}
                              onChange={handleChange}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="input-box">
                            <label>IRRF</label>
                            <input
                              type="number"
                              step="0.01"
                              name="irrf_descontado"
                              value={form.irrf_descontado}
                              onChange={handleChange}
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 5. Risco */}
                      <div
                        className="panel-section"
                        style={{ borderTop: '1px solid var(--cor-borda)', paddingTop: '16px' }}
                      >
                        <div className="section-header">
                          <Icons.AlertTriangle /> Risco
                        </div>
                        <div className="grid-2">
                          <div className="input-box border-red">
                            <label style={{ color: 'var(--cor-danger)' }}>Stop Loss</label>
                            <input
                              type="number"
                              step="0.01"
                              name="preco_stop"
                              value={form.preco_stop}
                              onChange={handleChange}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="input-box border-green">
                            <label style={{ color: 'var(--cor-success)' }}>Take Profit</label>
                            <input
                              type="number"
                              step="0.01"
                              name="preco_alvo"
                              value={form.preco_alvo}
                              onChange={handleChange}
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </aside>

                  {/* ================= RIGHT PANEL: DIÁRIO & STORYTELLING ================= */}
                  <main className="modal-right-panel">
                    {/* Sticky Header */}
                    <header className="right-panel-header">
                      <div className="modal-title">Diário de Trade</div>
                      {validationError && (
                        <div
                          style={{
                            padding: '12px 16px',
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            borderRadius: '8px',
                            color: '#ef4444',
                            fontSize: '14px',
                            fontWeight: 500,
                            marginBottom: '16px'
                          }}
                        >
                          {validationError}
                        </div>
                      )}

                      <div className="action-group">
                        <button type="button" className="btn-cancel" onClick={onClose}>
                          <Icons.X size={16} />
                          Cancelar
                        </button>
                        <button type="submit" className="btn-save" disabled={isSaving}>
                          <span>
                            {isSaving
                              ? 'Salvando...'
                              : editData
                                ? 'Salvar Alterações'
                                : 'Registrar Trade'}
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
                        <div style={{ paddingTop: '16px' }}>
                          <div className="section-header" style={{ marginBottom: '16px' }}>
                            <Icons.Image /> Evidências Visuais
                          </div>
                          <div className="media-grid-modern">
                            <label htmlFor="path_imagem" className="media-drop-btn">
                              {form.path_imagem ? (
                                <img
                                  src={getPreview(form.path_imagem)}
                                  className="media-preview-cover"
                                  alt="Gráfico"
                                />
                              ) : (
                                <>
                                  <Icons.Image size={24} />
                                  <span>Adicionar Imagem</span>
                                  {uploadProgress.imagem > 0 && uploadProgress.imagem < 100 && (
                                    <div className="upload-progress-bar">
                                      <div
                                        className="progress-fill"
                                        style={{ width: `${uploadProgress.imagem}%` }}
                                      ></div>
                                    </div>
                                  )}
                                </>
                              )}
                              <input
                                type="file"
                                id="path_imagem"
                                accept={ACCEPTED_IMAGE_TYPES.join(',')}
                                onChange={(e) => handleFile(e, 'path_imagem')}
                                style={{ display: 'none' }}
                              />
                            </label>

                            <label htmlFor="path_video" className="media-drop-btn">
                              {form.path_video ? (
                                <video
                                  src={getPreview(form.path_video)}
                                  className="media-preview-cover"
                                  controls
                                />
                              ) : (
                                <>
                                  <Icons.Video size={24} />
                                  <span>Adicionar Vídeo</span>
                                  {uploadProgress.video > 0 && uploadProgress.video < 100 && (
                                    <div className="upload-progress-bar">
                                      <div
                                        className="progress-fill"
                                        style={{ width: `${uploadProgress.video}%` }}
                                      ></div>
                                    </div>
                                  )}
                                </>
                              )}
                              <input
                                type="file"
                                id="path_video"
                                accept={ACCEPTED_VIDEO_TYPES.join(',')}
                                onChange={(e) => handleFile(e, 'path_video')}
                                style={{ display: 'none' }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </main>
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
    irrf_descontado: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  })
}
