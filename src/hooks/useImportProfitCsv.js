import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useToast } from '../components/Toast'
import { IMPORT_CSV_STEP } from '../components/importProfitCsv/constants'
import {
  formatProfitCsvImportLimitMessage,
  PROFIT_CSV_MAX_IMPORT_ROWS
} from '@shared/import/profitCsvPolicy'
import { api } from '../services/apiClient'
import { logger } from '../utils'

function buildDefaultSelection(trades) {
  return new Set(
    trades.filter((trade) => !trade._meta?.isDuplicate).map((trade) => trade._meta.lineNumber)
  )
}

function computePreviewStats(parseResult, selectedIds) {
  const trades = parseResult.trades
  const selected = trades.filter((trade) => selectedIds.has(trade._meta.lineNumber))
  const totalBruto = selected.reduce((sum, trade) => sum + (trade._meta?.bruto || 0), 0)
  const duplicates = trades.filter((trade) => trade._meta?.isDuplicate).length

  return {
    total: trades.length,
    selectedCount: selected.length,
    duplicates,
    totalBruto
  }
}

/**
 * Estado e ações do fluxo de importação CSV Profit Pro (web).
 */
export function useImportProfitCsv({ isOpen, onClose, onImported }) {
  const toast = useToast()
  const fileInputRef = useRef(null)
  const [step, setStep] = useState(IMPORT_CSV_STEP.SELECT)
  const [isProcessing, setIsProcessing] = useState(false)
  const [parseResult, setParseResult] = useState(null)
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [importedCount, setImportedCount] = useState(0)
  const [failedCount, setFailedCount] = useState(0)
  const [isPartialImport, setIsPartialImport] = useState(false)
  const [importedIds, setImportedIds] = useState([])

  const resetState = useCallback(() => {
    setStep(IMPORT_CSV_STEP.SELECT)
    setIsProcessing(false)
    setParseResult(null)
    setSelectedIds(new Set())
    setImportedCount(0)
    setFailedCount(0)
    setIsPartialImport(false)
    setImportedIds([])
  }, [])

  useEffect(() => {
    if (!isOpen) {
      resetState()
    }
  }, [isOpen, resetState])

  useEffect(() => {
    if (!isOpen) return undefined

    const handler = (event) => {
      if (event.key === 'Escape' && !isProcessing) {
        onClose()
      }
    }

    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, isProcessing, onClose])

  const applyParseResponse = useCallback(
    (parsed) => {
      if (!parsed.success) {
        toast.error(parsed.message || 'Falha ao processar o CSV')
        return false
      }

      const trades = parsed.data.trades || []
      if (trades.length === 0) {
        const skippedMsg =
          parsed.data.totalSkipped > 0
            ? ` (${parsed.data.totalSkipped} linha(s) foram ignoradas)`
            : ''
        toast.error(`Nenhum trade válido encontrado no arquivo${skippedMsg}`, 6000)
        return false
      }

      setSelectedIds(buildDefaultSelection(trades))
      setParseResult(parsed.data)
      setStep(IMPORT_CSV_STEP.PREVIEW)
      return true
    },
    [toast]
  )

  const parseCsvSource = useCallback(
    async (source) => {
      setIsProcessing(true)
      try {
        const parsed = await api.imports.parseProfitCsv(source)
        applyParseResponse(parsed)
      } catch (err) {
        logger.error('Erro ao importar CSV:', err)
        toast.error('Erro inesperado ao ler o arquivo')
      } finally {
        setIsProcessing(false)
      }
    },
    [applyParseResponse, toast]
  )

  const handleSelectFile = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFileInputChange = useCallback(
    async (event) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return

      await parseCsvSource(file)
    },
    [parseCsvSource]
  )

  const toggleSelection = useCallback((lineNumber) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(lineNumber)) {
        next.delete(lineNumber)
      } else {
        next.add(lineNumber)
      }
      return next
    })
  }, [])

  const toggleAll = useCallback(() => {
    if (!parseResult) return

    setSelectedIds((prev) => {
      if (prev.size === parseResult.trades.length) {
        return new Set()
      }
      return new Set(parseResult.trades.map((trade) => trade._meta.lineNumber))
    })
  }, [parseResult])

  const handleConfirmImport = useCallback(async () => {
    if (!parseResult) return

    const tradesToImport = parseResult.trades.filter((trade) =>
      selectedIds.has(trade._meta.lineNumber)
    )
    if (tradesToImport.length === 0) {
      toast.error('Selecione ao menos um trade para importar')
      return
    }

    if (tradesToImport.length > PROFIT_CSV_MAX_IMPORT_ROWS) {
      toast.error(formatProfitCsvImportLimitMessage(tradesToImport.length), 7000)
      return
    }

    setIsProcessing(true)
    try {
      const result = await api.imports.bulkCreate(tradesToImport)
      if (!result.success) {
        toast.error(result.message || 'Falha ao importar trades', 6000)
        return
      }

      setImportedCount(result.data.inserted)
      setFailedCount(result.data.failed?.length ?? 0)
      setIsPartialImport(Boolean(result.data.partial))
      setImportedIds(Array.isArray(result.data.ids) ? result.data.ids : [])
      setStep(IMPORT_CSV_STEP.RESULT)

      if (result.data.partial) {
        toast.warning(
          `${result.data.inserted} trade(s) importados; ${result.data.failed.length} falharam.`,
          8000
        )
      } else {
        toast.success(`${result.data.inserted} trade(s) importados com sucesso!`)
      }

      if (typeof onImported === 'function') {
        onImported(result.data.ids)
      }
    } catch (err) {
      logger.error('Erro ao importar trades:', err)
      toast.error('Erro inesperado durante a importação')
    } finally {
      setIsProcessing(false)
    }
  }, [onImported, parseResult, selectedIds, toast])

  const previewStats = useMemo(() => {
    if (!parseResult) return null
    return computePreviewStats(parseResult, selectedIds)
  }, [parseResult, selectedIds])

  const goToCategorize = useCallback(() => {
    setStep(IMPORT_CSV_STEP.CATEGORIZE)
  }, [])

  return {
    fileInputRef,
    step,
    isProcessing,
    parseResult,
    selectedIds,
    importedCount,
    failedCount,
    isPartialImport,
    importedIds,
    previewStats,
    resetState,
    handleSelectFile,
    handleFileInputChange,
    toggleSelection,
    toggleAll,
    handleConfirmImport,
    goToCategorize
  }
}
