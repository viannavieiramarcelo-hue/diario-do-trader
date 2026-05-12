import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import PropTypes from 'prop-types'

import { useToast } from './Toast'
import TradeFormLeft from './TradeFormLeft'
import TradeFormRight from './TradeFormRight'
import SuccessAnimation from './SuccessAnimation'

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
  OP_BUY,
  OP_SELL,
  logger
} from '../utils'

export default function TradeModal({ isOpen, onClose, onTradeSaved, editData }) {
  const toast = useToast()
  const [form, setForm] = useState(DEFAULT_TRADE_VALUES)
  const [isSaving, setIsSaving] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({ imagem: 0, video: 0 })

  useEffect(() => {
    if (isOpen) {
      if (editData) {
        // Set form with editData
        const newForm = {
          ...DEFAULT_TRADE_VALUES,
          ...editData,
          tipo_operacao:
            editData.tipo_operacao === 'COMPRA'
              ? OP_BUY
              : editData.tipo_operacao === 'VENDA'
                ? OP_SELL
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
          irrf_descontado: editData.irrf_descontado || '',
          // Clear media fields - will be loaded async
          path_imagem: null,
          path_video: null
        }
        setForm(newForm)

        // Load existing media asynchronously
        const loadExistingMedia = async () => {
          if (editData.has_image) {
            try {
              const result = await window.api.getTradeMedia(editData.id, 'image')
              if (result.success && result.data) {
                setForm((prev) => ({ ...prev, path_imagem: result.data }))
              }
            } catch (error) {
              console.error('Erro ao carregar imagem existente:', error)
            }
          }
          if (editData.has_video) {
            try {
              const result = await window.api.getTradeMedia(editData.id, 'video')
              if (result.success && result.data) {
                setForm((prev) => ({ ...prev, path_video: result.data }))
              }
            } catch (error) {
              console.error('Erro ao carregar vídeo existente:', error)
            }
          }
        }
        loadExistingMedia()
      } else {
        setForm({
          ...DEFAULT_TRADE_VALUES,
          datetime_entrada: getCurrentDateTimeISO(),
          tipo_ativo: 'Futuro',
          tipo_operacao: OP_BUY
        })
      }
    }
  }, [isOpen, editData])

  // if (!isOpen) return null // Removido para usar AnimatePresence

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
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
        // Exibe mensagem amigável via Toast apenas
        if (res.errors && typeof res.errors === 'object') {
          const errorMessages = Object.values(res.errors)
          errorMessages.forEach((msg) => toast.warning(msg, 5000))
        } else {
          toast.error(res.message || 'Falha ao salvar o trade')
        }
        setIsSaving(false)
      }
    } catch (error) {
      logger.error('Erro ao salvar:', error)
      toast.error('Erro ao salvar o trade. Tente novamente.')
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
                <SuccessAnimation editData={editData} />
              ) : (
                <div className="modal-layout-container">
                  {/* ================= LEFT PANEL: DADOS TÉCNICOS ================= */}
                  <TradeFormLeft
                    form={form}
                    handleChange={handleChange}
                    handleAssetBlur={handleAssetBlur}
                    setForm={setForm}
                  />

                  {/* ================= RIGHT PANEL: DIÁRIO & STORYTELLING ================= */}
                  <TradeFormRight
                    form={form}
                    handleChange={handleChange}
                    handleFile={handleFile}
                    uploadProgress={uploadProgress}
                    isSaving={isSaving}
                    editData={editData}
                    onClose={onClose}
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
    has_image: PropTypes.oneOfType([PropTypes.bool, PropTypes.number]),
    has_video: PropTypes.oneOfType([PropTypes.bool, PropTypes.number])
  })
}
