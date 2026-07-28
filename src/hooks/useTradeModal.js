import { useState, useEffect, useRef, useCallback } from 'react'

import { useToast } from '../components/Toast'
import {
  toSafeNumber,
  getCurrentDateTimeISO,
  formatToDateTimeInput,
  formatToDatabase,
  DEFAULT_TRADE_VALUES,
  MAX_IMAGE_SIZE,
  ACCEPTED_IMAGE_TYPES,
  VALIDATION_MESSAGES,
  OP_BUY,
  OP_SELL,
  dispatchMediaFile,
  logger
} from '../utils'
import { useTradeDraft, readTradeDraft, clearTradeDraft } from './useTradeDraft'
import { useFieldErrors } from './useFieldErrors'
import { useTrades } from './useTrades'
import {
  getMissingBehavioralFields,
  isTradeClosedForCategorization,
  isCategorizeHintDismissed,
  dismissCategorizeHintForDays
} from '../utils/behavioralCategorization'
import { useAtlas } from './useAtlas'
import { useAtlasAccess } from './useAtlasAccess'
import { useTradeEditImage } from './useTradeEditImage'
import { getAtlasErrorToastMessage } from '../utils/atlasErrors'
import { normalizeSeguiuPlanoToForm } from '@shared/trade/seguiuPlano.js'
import {
  TRADE_MODAL_STAGE_NARRATIVE as STAGE_NARRATIVE,
  TRADE_MODAL_STAGE_CONFIRM as STAGE_CONFIRM,
  hasQualitativeContent,
  formatDraftSavedAt,
  nullToEmpty
} from '../utils/tradeModalHelpers'

function inferTickForAsset(value) {
  const val = String(value || '').toUpperCase()
  if (val.startsWith('WDO')) return '10'
  if (val.startsWith('WIN')) return '0.20'
  return null
}

export function useTradeModal({ isOpen, onClose, onTradeSaved, editData }) {
  const toast = useToast()
  const { analyzeTrade } = useAtlas()
  const { isAtlasConfigured, isCheckingAtlasAccess } = useAtlasAccess()
  const { addTrade, updateTrade } = useTrades()
  const [form, setForm] = useState(DEFAULT_TRADE_VALUES)
  const [isSaving, setIsSaving] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({ imagem: 0 })
  const [wizardStage, setWizardStage] = useState(STAGE_NARRATIVE)

  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [atlasData, setAtlasData] = useState(null)
  const [narrativaInput, setNarrativaInput] = useState('')
  const [narrativaOriginal, setNarrativaOriginal] = useState('')

  const { errors, validateField, validateAll, resetErrors } = useFieldErrors()
  const [pendingDraft, setPendingDraft] = useState(null)
  const [categorizeHint, setCategorizeHint] = useState(null)
  const formRef = useRef(null)
  const editId = editData?.id ?? null

  const { previewUrl: editImagePreviewUrl, isLoading: isEditImageLoading } = useTradeEditImage(
    editData,
    { enabled: isOpen && Boolean(editData?.has_image) }
  )

  useTradeDraft({
    form,
    isOpen,
    editId,
    enabled: isOpen && !isSuccess && !isSaving
  })

  const hydrateFromEditData = useCallback(() => {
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
      // Preserva custos e IRRF — não há campos no formulário para reeditar.
      // Ambos são gerenciados por pregão (chips Custos/IRRF do Diário) e rateados
      // por trade pelo backend.
      custo_operacional: toSafeNumber(editData.custo_operacional),
      irrf_descontado: toSafeNumber(editData.irrf_descontado),
      // Supabase devolve null nos qualitativos ausentes — normaliza para '' nos
      // textareas controlados (evita crash no MarkdownTextarea.substring).
      setup: nullToEmpty(editData.setup),
      contexto: nullToEmpty(editData.contexto),
      execucao: nullToEmpty(editData.execucao),
      aprendizado: nullToEmpty(editData.aprendizado),
      narrativa_bruta: nullToEmpty(editData.narrativa_bruta),
      path_imagem: null,
      seguiu_plano: normalizeSeguiuPlanoToForm(editData.seguiu_plano)
    }
    setForm(newForm)
  }, [editData])

  useEffect(() => {
    if (!isOpen || !editData || !editImagePreviewUrl) return

    setForm((prev) => {
      if (typeof prev.path_imagem === 'string' && prev.path_imagem.startsWith('data:')) {
        return prev
      }
      if (prev.path_imagem === editImagePreviewUrl) return prev
      return { ...prev, path_imagem: editImagePreviewUrl }
    })
  }, [isOpen, editData, editImagePreviewUrl])

  useEffect(() => {
    if (!isOpen) return

    resetErrors()
    setAtlasData(null)
    setNarrativaInput('')
    setNarrativaOriginal('')

    if (editData) {
      hydrateFromEditData()
      setPendingDraft(null)
      if (hasQualitativeContent(editData)) {
        setWizardStage(STAGE_CONFIRM)
      } else {
        setWizardStage(STAGE_NARRATIVE)
      }
    } else {
      setForm({
        ...DEFAULT_TRADE_VALUES,
        datetime_entrada: getCurrentDateTimeISO(),
        tipo_ativo: 'Futuro',
        tipo_operacao: OP_BUY
      })
      setWizardStage(STAGE_NARRATIVE)
      const draft = readTradeDraft(null)
      setPendingDraft(draft)
    }
  }, [isOpen, editData, hydrateFromEditData, resetErrors])

  useEffect(() => {
    if (isOpen) return
    setCategorizeHint(null)
  }, [isOpen])

  const handleChange = (e) => {
    const { name, value } = e.target
    const nextValue =
      name === 'contexto_mercado' && value === ''
        ? null
        : name === 'estado_emocional' && value === ''
          ? null
          : value
    setForm((prev) => {
      const next = { ...prev, [name]: nextValue }
      // Infere o tick já na digitação do ativo — não depender só do blur evita
      // salvar WIN/WDO com o valor_tick default (1) e P&L/R errados
      if (name === 'ativo') {
        const inferredTick = inferTickForAsset(nextValue)
        if (inferredTick) next.valor_tick = inferredTick
      }
      return next
    })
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
    if (field !== 'path_imagem') return
    const file = e.target.files?.[0]
    if (file) {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        toast.error(VALIDATION_MESSAGES.invalidImageFormat)
        return
      }
      if (file.size > MAX_IMAGE_SIZE) {
        toast.error(VALIDATION_MESSAGES.imageTooLarge)
        return
      }

      const reader = new FileReader()

      reader.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const percentLoaded = Math.round((ev.loaded / ev.total) * 100)
          setUploadProgress((prev) => ({ ...prev, imagem: percentLoaded }))
        }
      }

      reader.onload = (ev) => {
        setForm((prev) => ({ ...prev, path_imagem: ev.target.result }))
        setUploadProgress((prev) => ({ ...prev, imagem: 100 }))
        setTimeout(() => {
          setUploadProgress((prev) => ({ ...prev, imagem: 0 }))
        }, 1000)
      }

      reader.readAsDataURL(file)
    }
  }

  const handleAnalyzeNarrative = async (narrativa) => {
    if (!isAtlasConfigured) return
    setIsAnalyzing(true)
    setNarrativaOriginal(narrativa)
    try {
      const response = await analyzeTrade(narrativa)
      if (response && response.success && response.data) {
        setAtlasData(response.data)
      } else {
        toast.error(getAtlasErrorToastMessage(response?.message))
      }
    } catch (error) {
      toast.error('Falha de comunicação com o ATLAS.')
      logger.error('Erro ATLAS:', error)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const runAtlasFlashCascade = (fieldKeys) => {
    if (!fieldKeys?.length || !formRef.current) return
    const STAGGER_MS = 220

    fieldKeys.forEach((key, idx) => {
      const el = formRef.current?.querySelector(`[data-atlas-field="${key}"]`)
      if (!el) return
      setTimeout(() => {
        if (idx === 0) {
          try {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          } catch {
            // Browsers sem suporte completo
          }
        }
        el.classList.remove('atlas-flash')

        el.offsetWidth // força reflow
        el.classList.add('atlas-flash')
        setTimeout(() => el.classList.remove('atlas-flash'), 1600)
      }, idx * STAGGER_MS)
    })
  }

  const handleApplyAtlasData = (data) => {
    const isEditing = Boolean(editData)

    const fieldMap = [
      ...(isEditing
        ? []
        : [
            {
              key: 'tipo_operacao',
              value: data.direcao === 'Compra' ? OP_BUY : data.direcao === 'Venda' ? OP_SELL : null
            }
          ]),
      { key: 'setup', value: data.setup },
      { key: 'contexto_mercado', value: data.contexto_mercado },
      { key: 'estado_emocional', value: data.estado_emocional },
      { key: 'seguiu_plano', value: data.seguiu_plano },
      { key: 'contexto', value: data.contexto_texto },
      { key: 'execucao', value: data.execucao_texto },
      { key: 'aprendizado', value: data.aprendizado_texto }
    ]

    const filledFields = fieldMap
      .filter((f) => f.value !== undefined && f.value !== null && f.value !== '')
      .map((f) => f.key)

    setForm((prev) => ({
      ...prev,
      tipo_operacao: isEditing
        ? prev.tipo_operacao
        : data.direcao === 'Compra'
          ? OP_BUY
          : data.direcao === 'Venda'
            ? OP_SELL
            : prev.tipo_operacao,
      setup: data.setup || prev.setup,
      modelo_al_brooks: data.modelo_al_brooks || prev.modelo_al_brooks,
      contexto_mercado: data.contexto_mercado || prev.contexto_mercado,
      estado_emocional: data.estado_emocional || prev.estado_emocional,
      atlas_analysis: data.atlas_analysis || prev.atlas_analysis,
      narrativa_bruta: narrativaOriginal,
      contexto: data.contexto_texto || prev.contexto,
      execucao: data.execucao_texto || prev.execucao,
      aprendizado: data.aprendizado_texto || prev.aprendizado,
      seguiu_plano:
        data.seguiu_plano !== undefined && data.seguiu_plano !== null
          ? normalizeSeguiuPlanoToForm(data.seguiu_plano)
          : prev.seguiu_plano
    }))

    if (isEditing) {
      toast.success(
        `ATLAS preencheu ${filledFields.length} campo(s). Números do trade preservados.`,
        4500
      )
    } else {
      toast.success('Dados extraídos! Confirme os valores financeiros para finalizar.')
    }

    setAtlasData(null)
    setWizardStage(STAGE_CONFIRM)
    requestAnimationFrame(() => {
      setTimeout(() => runAtlasFlashCascade(filledFields), 250)
    })
  }

  const handleSkipToConfirm = () => {
    setAtlasData(null)
    setWizardStage(STAGE_CONFIRM)
  }

  const handleRecoverDraft = () => {
    if (!pendingDraft?.form) return
    setForm((prev) => ({ ...prev, ...pendingDraft.form }))
    setPendingDraft(null)
    setWizardStage(STAGE_CONFIRM)
    toast.success('Rascunho recuperado.')
  }

  const handleDiscardDraft = () => {
    clearTradeDraft(null)
    setPendingDraft(null)
  }

  const executeSave = async () => {
    setIsSaving(true)
    try {
      const payload = {
        ...form,
        ativo: form.ativo.toUpperCase(),
        setup: form.setup?.toUpperCase(),
        modelo_al_brooks: form.modelo_al_brooks,
        contexto_mercado: form.contexto_mercado,
        estado_emocional: form.estado_emocional,
        atlas_analysis: form.atlas_analysis,
        narrativa_bruta: form.narrativa_bruta,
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
      const saveTrade = editData ? updateTrade : addTrade
      const res = await saveTrade(payload)

      if (res.success) {
        clearTradeDraft(editId)
        setIsSuccess(true)
        setTimeout(() => {
          setIsSuccess(false)
          setIsSaving(false)
          if (onTradeSaved) {
            onTradeSaved(res.data)
          } else {
            onClose()
          }
        }, 1500)
      } else {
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

  const performSubmit = async () => {
    if (wizardStage !== STAGE_CONFIRM) {
      setWizardStage(STAGE_CONFIRM)
      toast.info('Revise os dados na etapa «Números e diário» antes de salvar.', 4000)
      return
    }

    const validation = validateAll(form)
    if (Object.keys(validation).length > 0) {
      toast.warning('Revise os campos destacados antes de salvar.', 5000)
      setTimeout(() => {
        const first = formRef.current?.querySelector('.has-error input, .has-error select')
        if (first?.focus) first.focus()
      }, 50)
      return
    }

    const missing = getMissingBehavioralFields(form)
    if (isTradeClosedForCategorization(form) && missing.length > 0) {
      const dismissed = await isCategorizeHintDismissed()
      if (!dismissed) {
        setCategorizeHint({ missing })
        return
      }
    }

    await executeSave()
  }

  const handleCategorizeFill = () => {
    const firstKey = categorizeHint?.missing?.[0]?.key
    setCategorizeHint(null)
    setWizardStage(STAGE_CONFIRM)
    if (!firstKey) return
    setTimeout(() => {
      const el = formRef.current?.querySelector(`[data-atlas-field="${firstKey}"]`)
      if (!el) return
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      } catch {
        // ignore
      }
      const focusable = el.querySelector('select, input, button, textarea')
      focusable?.focus?.()
    }, 80)
  }

  const handleCategorizeSaveAnyway = async (dismissFor7Days) => {
    setCategorizeHint(null)
    if (dismissFor7Days) await dismissCategorizeHintForDays(7)
    await executeSave()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await performSubmit()
  }

  useEffect(() => {
    if (!isOpen) return undefined
    const node = formRef.current
    if (!node) return undefined

    const handlePaste = (e) => {
      const target = e.target
      const tag = target?.tagName?.toLowerCase()
      const items = e.clipboardData?.items || []
      const fileFromClipboard = Array.from(items).find(
        (item) => item.kind === 'file' && item.type.startsWith('image/')
      )
      if (!fileFromClipboard) return
      if ((tag === 'input' || tag === 'textarea') && e.clipboardData?.getData?.('text')) {
        return
      }
      const blob = fileFromClipboard.getAsFile()
      if (!blob) return
      e.preventDefault()
      const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg')
      const file = new File([blob], `print-${Date.now()}.${ext}`, { type: blob.type })
      const ok = dispatchMediaFile(file, handleFile)
      if (ok) {
        toast.success('Imagem colada do clipboard.')
        if (wizardStage === STAGE_NARRATIVE) setWizardStage(STAGE_CONFIRM)
      }
    }

    node.addEventListener('paste', handlePaste)
    return () => node.removeEventListener('paste', handlePaste)
    // handleFile é estável dentro do escopo do componente; intencionalmente
    // omitido para evitar re-attach do listener a cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, wizardStage, toast])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (isSaving) return
      onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isSaving, onClose])

  const showDraftBanner =
    !editData && wizardStage === STAGE_NARRATIVE && pendingDraft?.form && !atlasData

  return {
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
    editId,
    editImagePreviewUrl,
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
    hasQualitativeContent,
    showDraftBanner
  }
}
