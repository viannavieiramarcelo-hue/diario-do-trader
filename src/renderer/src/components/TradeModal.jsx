import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import PropTypes from 'prop-types'

import { useToast } from './Toast'
import TradeFormLeft from './TradeFormLeft'
import TradeFormRight from './TradeFormRight'
import SuccessAnimation from './SuccessAnimation'
import NarrativeInput from './NarrativeInput'
import AtlasPreview from './AtlasPreview'
import CategorizeTradeHintDialog from './CategorizeTradeHintDialog'
import { Sparkles, ClipboardList, ArrowRight, RotateCcw } from 'lucide-react'
import './Atlas.css'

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
  dispatchMediaFile,
  logger
} from '../utils'
import { sumRiskBrlForDay, calculateTradeResult } from '../utils/math/tradeResult'
import { calculateDayTradeIrrf, isDayTrade } from '../utils/math/fiscal'
import { toLocalDateKey, getLocalDateKeyToday, formatDateKeyPt } from '../utils/date'
import { useTradeDraft, readTradeDraft, clearTradeDraft } from '../hooks/useTradeDraft'
import { useFieldErrors } from '../hooks/useFieldErrors'
import {
  getMissingBehavioralFields,
  isTradeClosedForCategorization,
  isCategorizeHintDismissed,
  dismissCategorizeHintForDays
} from '../utils/behavioralCategorization'

const STAGE_NARRATIVE = 'narrative'
const STAGE_CONFIRM = 'confirm'

/**
 * Indica se o trade já possui algum conteúdo qualitativo (textos do diário,
 * setup, contexto de mercado, emoção, etc.). Trades vindos de importação de
 * CSV chegam sem nada disso e devem abrir direto na narrativa do ATLAS.
 */
const hasQualitativeContent = (trade) => {
  if (!trade) return false
  const fields = [
    trade.contexto,
    trade.execucao,
    trade.aprendizado,
    trade.setup,
    trade.contexto_mercado,
    trade.estado_emocional,
    trade.nota_execucao,
    trade.modelo_al_brooks,
    trade.atlas_analysis,
    trade.narrativa_bruta
  ]
  return fields.some((value) => value !== null && value !== undefined && value !== '')
}

const formatDraftSavedAt = (iso) => {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return ''
  }
}

export default function TradeModal({ isOpen, onClose, onTradeSaved, editData }) {
  const toast = useToast()
  const [form, setForm] = useState(DEFAULT_TRADE_VALUES)
  const [isSaving, setIsSaving] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({ imagem: 0, video: 0 })
  const [riskSettings, setRiskSettings] = useState({ capital: 0, dailyLimitPct: 0, trades: [] })

  // Wizard state — substitui as duas tabs por um fluxo linear de 2 estágios
  const [wizardStage, setWizardStage] = useState(STAGE_NARRATIVE)
  const [saveAndNew, setSaveAndNew] = useState(false)

  // ATLAS
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [atlasData, setAtlasData] = useState(null)
  const [narrativaInput, setNarrativaInput] = useState('')
  const [narrativaOriginal, setNarrativaOriginal] = useState('')

  // Validação inline + rascunho
  const { errors, validateField, validateAll, resetErrors } = useFieldErrors()
  const [pendingDraft, setPendingDraft] = useState(null)
  const [categorizeHint, setCategorizeHint] = useState(null)
  const formRef = useRef(null)
  const editId = editData?.id ?? null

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
      custo_operacional: editData.custo_operacional || '',
      irrf_descontado: editData.irrf_descontado || '',
      path_imagem: null,
      path_video: null
    }
    setForm(newForm)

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
  }, [editData])

  // Inicialização ao abrir o modal
  useEffect(() => {
    if (!isOpen) return

    resetErrors()
    setAtlasData(null)
    setNarrativaInput('')
    setNarrativaOriginal('')

    if (editData) {
      hydrateFromEditData()
      setPendingDraft(null)
      // Trade existente sem conteúdo qualitativo (ex: vindo da importação CSV)
      // abre direto na narrativa para o trader usar o ATLAS Assist.
      // Trade já preenchido abre na confirmação (fluxo de revisão tradicional).
      if (hasQualitativeContent(editData)) {
        setWizardStage(STAGE_CONFIRM)
      } else {
        setWizardStage(STAGE_NARRATIVE)
      }
    } else {
      // Novo trade: começa em narrativa
      setForm({
        ...DEFAULT_TRADE_VALUES,
        datetime_entrada: getCurrentDateTimeISO(),
        tipo_ativo: 'Futuro',
        tipo_operacao: OP_BUY
      })
      setWizardStage(STAGE_NARRATIVE)
      // Verifica rascunho recuperável
      const draft = readTradeDraft(null)
      setPendingDraft(draft)
    }
  }, [isOpen, editData, hydrateFromEditData, resetErrors])

  useEffect(() => {
    if (isOpen) return
    setCategorizeHint(null)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    ;(async () => {
      try {
        const [cRes, dRes, tRes] = await Promise.all([
          window.api.settings.get('account_capital'),
          window.api.settings.get('daily_risk_limit_pct'),
          window.api.getTrades()
        ])
        if (cancelled) return
        const capital = cRes?.success && cRes.data != null ? Number(cRes.data) : 0
        const dailyLimitPct = dRes?.success && dRes.data != null ? Number(dRes.data) : 0
        const trades = tRes?.success && Array.isArray(tRes.data) ? tRes.data : []
        setRiskSettings({ capital, dailyLimitPct, trades })
      } catch (err) {
        logger.warn('TradeModal: carregar contexto de risco', err)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isOpen])

  const riskDayKey = useMemo(
    () => toLocalDateKey(form.datetime_entrada) || getLocalDateKeyToday(),
    [form.datetime_entrada]
  )

  const otherDayRiskBrl = useMemo(
    () => sumRiskBrlForDay(riskSettings.trades, riskDayKey, editData?.id ?? null),
    [riskSettings.trades, riskDayKey, editData?.id]
  )

  const riskDayLabel = useMemo(() => formatDateKeyPt(riskDayKey), [riskDayKey])

  // Auto-infere o IRRF (Day Trade: 1% × max(0, bruto − custo)) sempre que os
  // campos de cálculo mudarem. Trades importados via CSV chegam com IRRF
  // estimado assumindo custo zero; ao editar o custo operacional, o IRRF
  // precisa ser recomputado automaticamente para refletir a regra da Receita.
  // O usuário ainda pode sobrescrever manualmente o valor — o override só vale
  // até a próxima alteração em algum campo de cálculo (a próxima execução do
  // effect convergirá para o valor inferido).
  const {
    preco_entrada: precoEntradaForm,
    preco_saida: precoSaidaForm,
    qtd_contratos: qtdContratosForm,
    valor_tick: valorTickForm,
    tipo_operacao: tipoOperacaoForm,
    custo_operacional: custoOperacionalForm,
    datetime_entrada: dtEntradaForm,
    datetime_saida: dtSaidaForm,
    irrf_descontado: irrfForm
  } = form
  useEffect(() => {
    if (!isOpen) return
    const tradeView = {
      preco_entrada: precoEntradaForm,
      preco_saida: precoSaidaForm,
      qtd_contratos: qtdContratosForm,
      valor_tick: valorTickForm,
      tipo_operacao: tipoOperacaoForm,
      custo_operacional: custoOperacionalForm,
      datetime_entrada: dtEntradaForm,
      datetime_saida: dtSaidaForm
    }
    if (!isDayTrade(tradeView)) return
    const result = calculateTradeResult(tradeView)
    if (!result.isFechado) return
    const newIrrf = calculateDayTradeIrrf(result.bruto, custoOperacionalForm)
    const currentIrrf = parseFloat(irrfForm) || 0
    if (Math.abs(currentIrrf - newIrrf) > 0.005) {
      setForm((prev) => ({ ...prev, irrf_descontado: newIrrf }))
    }
  }, [
    isOpen,
    precoEntradaForm,
    precoSaidaForm,
    qtdContratosForm,
    valorTickForm,
    tipoOperacaoForm,
    custoOperacionalForm,
    dtEntradaForm,
    dtSaidaForm,
    irrfForm
  ])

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

  const handleAnalyzeNarrative = async (narrativa) => {
    setIsAnalyzing(true)
    setNarrativaOriginal(narrativa)
    try {
      const response = await window.api.atlas.analyzeTrade(narrativa)
      if (response && response.success && response.data) {
        setAtlasData(response.data)
      } else {
        const errorMsg = response?.message || 'O ATLAS retornou uma resposta inválida.'
        if (errorMsg.includes('429') || errorMsg.includes('quota') || errorMsg.includes('Quota')) {
          toast.error(
            'Limite gratuito diário da API do Gemini atingido. Tente novamente amanhã ou cadastre um cartão de crédito no Google AI Studio.'
          )
        } else if (errorMsg.includes('503')) {
          toast.error(
            'Servidores do Google estão sobrecarregados no momento. Tente novamente em alguns instantes.'
          )
        } else {
          toast.error(`Erro do ATLAS: ${errorMsg}`)
        }
      }
    } catch (error) {
      toast.error('Falha de comunicação com o backend.')
      console.error('Erro IPC ATLAS:', error)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleApplyAtlasData = (data) => {
    const isEditing = Boolean(editData)

    // Em modo edição, NUNCA sobrescrevemos tipo_operacao — o usuário já
    // confirmou a direção (especialmente trades vindos de importação CSV
    // onde a direção foi extraída do "Lado" Profit). Só aplicamos a direção
    // detectada pelo ATLAS em trades NOVOS.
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
      { key: 'nota_execucao', value: data.nota_execucao },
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
      // Direção: protegida em edição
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
      nota_execucao: data.nota_execucao || prev.nota_execucao,
      atlas_analysis: data.atlas_analysis || prev.atlas_analysis,
      narrativa_bruta: narrativaOriginal,
      contexto: data.contexto_texto || prev.contexto,
      execucao: data.execucao_texto || prev.execucao,
      aprendizado: data.aprendizado_texto || prev.aprendizado,
      seguiu_plano:
        data.seguiu_plano !== undefined && data.seguiu_plano !== null
          ? String(data.seguiu_plano).toLowerCase() === 'true' || data.seguiu_plano === 1
            ? 1
            : 0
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
    // Aguarda o estágio 2 renderizar para então animar os campos preenchidos
    requestAnimationFrame(() => {
      setTimeout(() => runAtlasFlashCascade(filledFields), 250)
    })
  }

  /**
   * Faz scroll até o primeiro campo preenchido pelo ATLAS e aplica a animação
   * `atlas-flash` em cascata (200ms entre cada). Os campos são identificados
   * por data-atlas-field nos componentes do estágio 2.
   */
  const runAtlasFlashCascade = (fieldKeys) => {
    if (!fieldKeys?.length || !formRef.current) return
    const STAGGER_MS = 220

    fieldKeys.forEach((key, idx) => {
      const el = formRef.current?.querySelector(`[data-atlas-field="${key}"]`)
      if (!el) return
      setTimeout(() => {
        // Apenas o primeiro recebe scroll-into-view
        if (idx === 0) {
          try {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          } catch {
            // Browsers sem suporte completo
          }
        }
        // Remove e re-aplica a classe para garantir o restart da animação
        el.classList.remove('atlas-flash')

        el.offsetWidth // força reflow
        el.classList.add('atlas-flash')
        // Limpa a classe após a animação para não acumular
        setTimeout(() => el.classList.remove('atlas-flash'), 1600)
      }, idx * STAGGER_MS)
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

  const executeSave = async (openNew) => {
    setIsSaving(true)
    setSaveAndNew(openNew)
    try {
      const payload = {
        ...form,
        ativo: form.ativo.toUpperCase(),
        setup: form.setup?.toUpperCase(),
        modelo_al_brooks: form.modelo_al_brooks,
        contexto_mercado: form.contexto_mercado,
        estado_emocional: form.estado_emocional,
        nota_execucao: form.nota_execucao,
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
      const apiFunc = editData ? window.api.updateTrade : window.api.addTrade
      const res = await apiFunc(payload)

      if (res.success) {
        // Sucesso: limpa rascunho persistido (não queremos recuperar algo já salvo)
        clearTradeDraft(editId)
        setIsSuccess(true)
        setTimeout(() => {
          setIsSuccess(false)
          setIsSaving(false)
          if (openNew && !editData) {
            // Preserva ativo / TF / setup / tipo para registrar o próximo trade
            // da mesma sessão de revisão pós-pregão.
            const carryOver = {
              ativo: form.ativo,
              tipo_ativo: form.tipo_ativo,
              tempo_grafico: form.tempo_grafico,
              valor_tick: form.valor_tick,
              setup: form.setup,
              tipo_operacao: form.tipo_operacao
            }
            setForm({
              ...DEFAULT_TRADE_VALUES,
              ...carryOver,
              datetime_entrada: getCurrentDateTimeISO()
            })
            setNarrativaInput('')
            setNarrativaOriginal('')
            setAtlasData(null)
            setPendingDraft(null)
            resetErrors()
            setWizardStage(STAGE_NARRATIVE)
            setSaveAndNew(false)
            // Notifica o pai para atualizar a lista, sem fechar o modal
            if (onTradeSaved) onTradeSaved({ keepOpen: true })
            return
          }
          if (onTradeSaved) {
            onTradeSaved()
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

  const performSubmit = async ({ openNew }) => {
    if (wizardStage !== STAGE_CONFIRM) {
      setWizardStage(STAGE_CONFIRM)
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
        setCategorizeHint({ missing, openNew })
        return
      }
    }

    await executeSave(openNew)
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
    const openNew = categorizeHint?.openNew ?? false
    setCategorizeHint(null)
    if (dismissFor7Days) await dismissCategorizeHintForDays(7)
    await executeSave(openNew)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await performSubmit({ openNew: false })
  }

  const handleSubmitAndNew = async () => {
    await performSubmit({ openNew: true })
  }

  // Paste global de imagens (Ctrl+V em qualquer lugar do modal) — útil
  // para colar prints do TradingView durante a revisão pós-pregão.
  useEffect(() => {
    if (!isOpen) return undefined
    const node = formRef.current
    if (!node) return undefined

    const handlePaste = (e) => {
      // Não interfere quando o usuário cola texto em um input/textarea
      const target = e.target
      const tag = target?.tagName?.toLowerCase()
      const items = e.clipboardData?.items || []
      const fileFromClipboard = Array.from(items).find(
        (item) => item.kind === 'file' && item.type.startsWith('image/')
      )
      if (!fileFromClipboard) return
      // Se o foco está em campo de texto e há texto sendo colado também, deixa passar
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

  // Esc fecha o modal (com confirmação implícita: rascunho é autosalvo).
  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return
      // Se está num textarea com conteúdo selecionado e o usuário quer apenas
      // sair do campo, deixa o comportamento default; o modal só fecha quando
      // Esc não tem outra ação no foco. Aqui mantemos simples: sempre fecha.
      e.preventDefault()
      if (isSaving) return
      onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isSaving, onClose])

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

  const showDraftBanner =
    !editData && wizardStage === STAGE_NARRATIVE && pendingDraft?.form && !atlasData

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
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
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
                      // Em edição, ambos estágios são sempre acessíveis (trader
                      // pode ir e voltar livremente). Em novo trade, só libera
                      // o estágio 2 após o trader ter avançado.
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
                    {wizardStage === STAGE_NARRATIVE && (
                      <button type="button" className="stepper-skip" onClick={handleSkipToConfirm}>
                        {editData ? 'Voltar aos números' : 'Pular preenchimento direto'}
                        <ArrowRight size={14} />
                      </button>
                    )}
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
                        <NarrativeInput
                          narrative={narrativaInput}
                          setNarrative={setNarrativaInput}
                          onAnalyze={handleAnalyzeNarrative}
                          isAnalyzing={isAnalyzing}
                          isEdit={Boolean(editData)}
                        />
                        {atlasData ? (
                          <AtlasPreview
                            analysisData={atlasData}
                            originalForm={form}
                            onApply={handleApplyAtlasData}
                            onCancel={() => setAtlasData(null)}
                          />
                        ) : (
                          <div className="atlas-empty-side">
                            <div className="atlas-empty-side__title">
                              <Sparkles size={16} /> Pré-visualização do ATLAS
                            </div>
                            <p>
                              Conte sua história à esquerda. O ATLAS vai extrair setup, contexto,
                              emoção e disciplina automaticamente.
                            </p>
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
                          accountCapital={riskSettings.capital}
                          dailyRiskLimitPct={riskSettings.dailyLimitPct}
                          otherDayRiskBrl={otherDayRiskBrl}
                          riskDayKey={riskDayKey}
                          riskDayLabel={riskDayLabel}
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
                          onClose={onClose}
                          onSubmitAndNew={editData ? null : handleSubmitAndNew}
                          isSubmittingAndNew={saveAndNew}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </AnimatePresence>
          </motion.form>
        </motion.div>
      )}

      <CategorizeTradeHintDialog
        isOpen={Boolean(categorizeHint)}
        missingFields={categorizeHint?.missing ?? []}
        onFill={handleCategorizeFill}
        onSaveAnyway={handleCategorizeSaveAnyway}
        onCancel={() => setCategorizeHint(null)}
      />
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
