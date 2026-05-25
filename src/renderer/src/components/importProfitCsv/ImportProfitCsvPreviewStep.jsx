import PropTypes from 'prop-types'
import { AlertTriangle, Loader2 } from 'lucide-react'

import { formatCurrency } from '../../utils/math/core'
import { formatDate, formatTime } from '../../utils/date'
import {
  importCsvParseResultShape,
  importCsvPreviewStatsShape
} from './propTypes'

const PRICE_FORMAT = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
}

function formatPrice(value) {
  return Number(value).toLocaleString('pt-BR', PRICE_FORMAT)
}

function formatBruto(value) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—'
  }
  return formatCurrency(value)
}

export default function ImportProfitCsvPreviewStep({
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
                  <td>{formatDate(trade.datetime_entrada) || '—'}</td>
                  <td>{formatTime(trade.datetime_entrada) || '—'}</td>
                  <td>{formatTime(trade.datetime_saida) || '—'}</td>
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
                  <td className="num">{formatPrice(trade.preco_entrada)}</td>
                  <td className="num">{formatPrice(trade.preco_saida)}</td>
                  <td className={`num ${bruto > 0 ? 'is-profit' : bruto < 0 ? 'is-loss' : ''}`}>
                    {formatBruto(bruto)}
                  </td>
                  <td className="import-csv-warnings">
                    {isDuplicate && (
                      <span className="import-csv-tag import-csv-tag--warning">Já existe</span>
                    )}
                    {warnings.map((warning) => (
                      <span
                        key={warning}
                        className="import-csv-tag import-csv-tag--info"
                        title={warning}
                      >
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
              Total bruto selecionado: <strong>{formatBruto(previewStats.totalBruto)}</strong>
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

ImportProfitCsvPreviewStep.propTypes = {
  parseResult: importCsvParseResultShape.isRequired,
  selectedIds: PropTypes.instanceOf(Set).isRequired,
  previewStats: importCsvPreviewStatsShape.isRequired,
  toggleSelection: PropTypes.func.isRequired,
  toggleAll: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  isProcessing: PropTypes.bool.isRequired
}
