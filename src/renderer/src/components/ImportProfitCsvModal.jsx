import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import PropTypes from 'prop-types'
import { Upload, FileText, X, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react'
import { useToast } from './Toast'
import { logger } from '../utils'
import './ImportProfitCsvModal.css'

const STEP_SELECT = 'select'
const STEP_PREVIEW = 'preview'
const STEP_RESULT = 'result'

function formatBrl(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2
  })
}

function formatTime(datetime) {
  if (!datetime) return '—'
  // "YYYY-MM-DD HH:MM:00" → "HH:MM"
  const match = /(\d{2}):(\d{2}):\d{2}$/.exec(datetime)
  if (!match) return datetime
  return `${match[1]}:${match[2]}`
}

function formatDate(datetime) {
  if (!datetime) return '—'
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(datetime)
  if (!match) return datetime
  const [, y, m, d] = match
  return `${d}/${m}/${y}`
}

export default function ImportProfitCsvModal({ isOpen, onClose, onImported }) {
  const toast = useToast()
  const [step, setStep] = useState(STEP_SELECT)
  const [isProcessing, setIsProcessing] = useState(false)
  const [parseResult, setParseResult] = useState(null)
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [importedCount, setImportedCount] = useState(0)

  const resetState = useCallback(() => {
    setStep(STEP_SELECT)
    setIsProcessing(false)
    setParseResult(null)
    setSelectedIds(new Set())
    setImportedCount(0)
  }, [])

  useEffect(() => {
    if (!isOpen) {
      resetState()
    }
  }, [isOpen, resetState])

  useEffect(() => {
    if (!isOpen) return undefined
    const handler = (e) => {
      if (e.key === 'Escape' && !isProcessing) {
        onClose()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, isProcessing, onClose])

  const handleSelectFile = useCallback(async () => {
    if (!window.api?.imports?.selectCsv) {
      toast.error(
        'API de importação indisponível. Feche e reabra o app (o preload precisa ser recarregado).',
        8000
      )
      return
    }
    setIsProcessing(true)
    try {
      const selection = await window.api.imports.selectCsv()
      if (!selection.success) {
        toast.error(selection.message || 'Não foi possível abrir o seletor')
        return
      }
      const { filePath } = selection.data
      if (!filePath) {
        // Usuário cancelou
        return
      }

      const parsed = await window.api.imports.parseProfitCsv(filePath)
      if (!parsed.success) {
        toast.error(parsed.message || 'Falha ao processar o CSV')
        return
      }

      const trades = parsed.data.trades || []
      if (trades.length === 0) {
        const skippedMsg =
          parsed.data.totalSkipped > 0
            ? ` (${parsed.data.totalSkipped} linha(s) foram ignoradas)`
            : ''
        toast.error(`Nenhum trade válido encontrado no arquivo${skippedMsg}`, 6000)
        return
      }

      // Por padrão, marca todos os não-duplicados
      const defaultSelection = new Set(
        trades.filter((t) => !t._meta?.isDuplicate).map((t) => t._meta.lineNumber)
      )
      setSelectedIds(defaultSelection)
      setParseResult(parsed.data)
      setStep(STEP_PREVIEW)
    } catch (err) {
      logger.error('Erro ao importar CSV:', err)
      toast.error('Erro inesperado ao ler o arquivo')
    } finally {
      setIsProcessing(false)
    }
  }, [toast])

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
      return new Set(parseResult.trades.map((t) => t._meta.lineNumber))
    })
  }, [parseResult])

  const handleConfirmImport = useCallback(async () => {
    if (!parseResult) return
    const tradesToImport = parseResult.trades.filter((t) => selectedIds.has(t._meta.lineNumber))
    if (tradesToImport.length === 0) {
      toast.error('Selecione ao menos um trade para importar')
      return
    }

    if (!window.api?.imports?.bulkCreate) {
      toast.error(
        'API de importação indisponível. Feche e reabra o app (o preload precisa ser recarregado).',
        8000
      )
      return
    }
    setIsProcessing(true)
    try {
      const result = await window.api.imports.bulkCreate(tradesToImport)
      if (!result.success) {
        toast.error(result.message || 'Falha ao importar trades', 6000)
        return
      }
      setImportedCount(result.data.inserted)
      setStep(STEP_RESULT)
      toast.success(`${result.data.inserted} trade(s) importados com sucesso!`)
      if (typeof onImported === 'function') {
        onImported(result.data.ids)
      }
    } catch (err) {
      logger.error('Erro ao importar trades:', err)
      toast.error('Erro inesperado durante a importação')
    } finally {
      setIsProcessing(false)
    }
  }, [parseResult, selectedIds, toast, onImported])

  const previewStats = useMemo(() => {
    if (!parseResult) return null
    const trades = parseResult.trades
    const selected = trades.filter((t) => selectedIds.has(t._meta.lineNumber))
    const totalBruto = selected.reduce((sum, t) => sum + (t._meta?.bruto || 0), 0)
    const duplicates = trades.filter((t) => t._meta?.isDuplicate).length
    return {
      total: trades.length,
      selectedCount: selected.length,
      duplicates,
      totalBruto
    }
  }, [parseResult, selectedIds])

  if (!isOpen) return null

  return createPortal(
    <div className="import-csv-overlay" role="dialog" aria-modal="true">
      <div className="import-csv-modal">
        <header className="import-csv-header">
          <div className="import-csv-title">
            <FileText size={20} />
            <h2>Importar trades do Profit Pro</h2>
          </div>
          <button
            type="button"
            className="import-csv-close"
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </header>

        {step === STEP_SELECT && (
          <SelectStep onSelectFile={handleSelectFile} isProcessing={isProcessing} />
        )}

        {step === STEP_PREVIEW && parseResult && (
          <PreviewStep
            parseResult={parseResult}
            selectedIds={selectedIds}
            previewStats={previewStats}
            toggleSelection={toggleSelection}
            toggleAll={toggleAll}
            onConfirm={handleConfirmImport}
            onCancel={onClose}
            isProcessing={isProcessing}
          />
        )}

        {step === STEP_RESULT && (
          <ResultStep importedCount={importedCount} onClose={onClose} onImportMore={resetState} />
        )}
      </div>
    </div>,
    document.body
  )
}

function SelectStep({ onSelectFile, isProcessing }) {
  return (
    <div className="import-csv-body">
      <div className="import-csv-dropzone">
        <Upload size={48} className="import-csv-dropzone__icon" />
        <h3>Selecione o relatório CSV do Profit Pro</h3>
        <p className="import-csv-help">
          Aceitamos o relatório padrão exportado pela plataforma Profit. Os trades aparecerão em uma
          tela de pré-visualização para você confirmar antes de importar.
        </p>
        <button
          type="button"
          className="btn-primario"
          onClick={onSelectFile}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <>
              <Loader2 size={16} className="import-csv-spinner" />
              <span>Processando...</span>
            </>
          ) : (
            <>
              <Upload size={16} />
              <span>Selecionar arquivo CSV</span>
            </>
          )}
        </button>
      </div>

      <div className="import-csv-disclaimer">
        <h4>O que será importado:</h4>
        <ul>
          <li>Horários de abertura e fechamento (apenas hh:mm)</li>
          <li>Ativo, direção (Compra/Venda) e quantidade</li>
          <li>
            Preço de entrada e saída <strong>respeitando a direção da operação</strong>
          </li>
          <li>IRRF estimado em 1% do lucro bruto (recalcule após preencher custos)</li>
        </ul>
        <h4>O que não será importado:</h4>
        <ul>
          <li>Contexto, execução e aprendizado (preencha pelo ATLAS depois)</li>
          <li>Stop, alvo, custo operacional e mídia (edite cada trade manualmente)</li>
          <li>Operações em aberto (sem fechamento)</li>
        </ul>
      </div>
    </div>
  )
}

function PreviewStep({
  parseResult,
  selectedIds,
  previewStats,
  toggleSelection,
  toggleAll,
  onConfirm,
  onCancel,
  isProcessing
}) {
  const allSelected =
    parseResult.trades.length > 0 && selectedIds.size === parseResult.trades.length

  return (
    <div className="import-csv-body import-csv-body--preview">
      <div className="import-csv-summary">
        <div className="import-csv-summary__item">
          <span className="import-csv-summary__label">Detectados</span>
          <span className="import-csv-summary__value">{previewStats.total}</span>
        </div>
        <div className="import-csv-summary__item">
          <span className="import-csv-summary__label">Selecionados</span>
          <span className="import-csv-summary__value">{previewStats.selectedCount}</span>
        </div>
        {previewStats.duplicates > 0 && (
          <div className="import-csv-summary__item import-csv-summary__item--warning">
            <AlertTriangle size={14} />
            <span>
              {previewStats.duplicates} possível(is) duplicata(s) — desmarcadas por padrão
            </span>
          </div>
        )}
        {parseResult.totalSkipped > 0 && (
          <div className="import-csv-summary__item import-csv-summary__item--muted">
            <span>{parseResult.totalSkipped} linha(s) inválida(s) ignorada(s)</span>
          </div>
        )}
      </div>

      <div className="import-csv-table-wrapper custom-scrollbar">
        <table className="import-csv-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Selecionar todos"
                />
              </th>
              <th>Data</th>
              <th>Abertura</th>
              <th>Fechamento</th>
              <th>Ativo</th>
              <th>Dir.</th>
              <th>Qtd</th>
              <th className="num">Entrada</th>
              <th className="num">Saída</th>
              <th className="num">Bruto</th>
              <th>Aviso</th>
            </tr>
          </thead>
          <tbody>
            {parseResult.trades.map((trade) => {
              const lineNumber = trade._meta.lineNumber
              const isSelected = selectedIds.has(lineNumber)
              const isDuplicate = trade._meta?.isDuplicate
              const warnings = trade._meta?.warnings || []
              const bruto = trade._meta?.bruto

              return (
                <tr
                  key={lineNumber}
                  className={[isDuplicate ? 'is-duplicate' : '', isSelected ? 'is-selected' : '']
                    .filter(Boolean)
                    .join(' ')}
                >
                  <td>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelection(lineNumber)}
                      aria-label={`Selecionar trade da linha ${lineNumber}`}
                    />
                  </td>
                  <td>{formatDate(trade.datetime_entrada)}</td>
                  <td>{formatTime(trade.datetime_entrada)}</td>
                  <td>{formatTime(trade.datetime_saida)}</td>
                  <td>{trade.ativo}</td>
                  <td>
                    <span
                      className={`import-csv-pill ${
                        trade.tipo_operacao === 'Compra'
                          ? 'import-csv-pill--buy'
                          : 'import-csv-pill--sell'
                      }`}
                    >
                      {trade.tipo_operacao === 'Compra' ? 'C' : 'V'}
                    </span>
                  </td>
                  <td>{trade.qtd_contratos}</td>
                  <td className="num">
                    {Number(trade.preco_entrada).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </td>
                  <td className="num">
                    {Number(trade.preco_saida).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </td>
                  <td className={`num ${bruto > 0 ? 'is-profit' : bruto < 0 ? 'is-loss' : ''}`}>
                    {bruto !== null ? formatBrl(bruto) : '—'}
                  </td>
                  <td className="import-csv-warnings">
                    {isDuplicate && (
                      <span className="import-csv-tag import-csv-tag--warning">Já existe</span>
                    )}
                    {warnings.map((w) => (
                      <span key={w} className="import-csv-tag import-csv-tag--info" title={w}>
                        Tick manual
                      </span>
                    ))}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <footer className="import-csv-footer">
        <div className="import-csv-footer__total">
          {previewStats.selectedCount > 0 && (
            <span>
              Total bruto selecionado: <strong>{formatBrl(previewStats.totalBruto)}</strong>
            </span>
          )}
        </div>
        <div className="import-csv-footer__actions">
          <button type="button" className="btn-cancel" onClick={onCancel} disabled={isProcessing}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn-primario"
            onClick={onConfirm}
            disabled={isProcessing || previewStats.selectedCount === 0}
          >
            {isProcessing ? (
              <>
                <Loader2 size={16} className="import-csv-spinner" />
                <span>Importando...</span>
              </>
            ) : (
              <span>
                Importar {previewStats.selectedCount}{' '}
                {previewStats.selectedCount === 1 ? 'trade' : 'trades'}
              </span>
            )}
          </button>
        </div>
      </footer>
    </div>
  )
}

function ResultStep({ importedCount, onClose, onImportMore }) {
  return (
    <div className="import-csv-body import-csv-body--result">
      <CheckCircle2 size={64} className="import-csv-success-icon" />
      <h3>
        {importedCount} {importedCount === 1 ? 'trade importado' : 'trades importados'} com sucesso
      </h3>
      <p className="import-csv-help">
        Os trades já aparecem no seu diário. Abra cada um para adicionar contexto, execução e
        aprendizado pelo ATLAS, e para preencher os custos operacionais — o
        <strong> IRRF é recalculado automaticamente</strong> conforme você ajusta os custos.
      </p>
      <div className="import-csv-result-actions">
        <button type="button" className="btn-cancel" onClick={onImportMore}>
          Importar outro arquivo
        </button>
        <button type="button" className="btn-primario" onClick={onClose}>
          Concluir
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// PropTypes
// ---------------------------------------------------------------------------

const tradeShape = PropTypes.shape({
  ativo: PropTypes.string,
  tipo_operacao: PropTypes.string,
  qtd_contratos: PropTypes.number,
  preco_entrada: PropTypes.number,
  preco_saida: PropTypes.number,
  datetime_entrada: PropTypes.string,
  datetime_saida: PropTypes.string,
  _meta: PropTypes.shape({
    lineNumber: PropTypes.number,
    bruto: PropTypes.number,
    pontos: PropTypes.number,
    isDuplicate: PropTypes.bool,
    warnings: PropTypes.arrayOf(PropTypes.string)
  })
})

ImportProfitCsvModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onImported: PropTypes.func
}

SelectStep.propTypes = {
  onSelectFile: PropTypes.func.isRequired,
  isProcessing: PropTypes.bool.isRequired
}

PreviewStep.propTypes = {
  parseResult: PropTypes.shape({
    trades: PropTypes.arrayOf(tradeShape).isRequired,
    totalSkipped: PropTypes.number,
    accountMeta: PropTypes.object
  }).isRequired,
  selectedIds: PropTypes.instanceOf(Set).isRequired,
  previewStats: PropTypes.shape({
    total: PropTypes.number.isRequired,
    selectedCount: PropTypes.number.isRequired,
    duplicates: PropTypes.number.isRequired,
    totalBruto: PropTypes.number.isRequired
  }).isRequired,
  toggleSelection: PropTypes.func.isRequired,
  toggleAll: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  isProcessing: PropTypes.bool.isRequired
}

ResultStep.propTypes = {
  importedCount: PropTypes.number.isRequired,
  onClose: PropTypes.func.isRequired,
  onImportMore: PropTypes.func.isRequired
}
