import PropTypes from 'prop-types'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'

import { PROFIT_CSV_PARTIAL_ERROR_POLICY } from '@shared/import/profitCsvPolicy'

export default function ImportProfitCsvResultStep({
  importedCount,
  failedCount,
  isPartialImport,
  canCategorize,
  onClose,
  onImportMore,
  onCategorize
}) {
  const Icon = isPartialImport ? AlertTriangle : CheckCircle2
  const iconClass = isPartialImport
    ? 'import-csv-success-icon import-csv-success-icon--warning'
    : 'import-csv-success-icon'

  return (
    <div className="import-csv-body import-csv-body--result">
      <Icon size={64} className={iconClass} />
      <h3>
        {importedCount} {importedCount === 1 ? 'trade importado' : 'trades importados'}
        {isPartialImport ? ' (importação parcial)' : ' com sucesso'}
      </h3>
      {isPartialImport ? (
        <p className="import-csv-help">
          {failedCount} {failedCount === 1 ? 'linha falhou' : 'linhas falharam'} na validação ou em
          algum lote de gravação. {PROFIT_CSV_PARTIAL_ERROR_POLICY}
        </p>
      ) : (
        <p className="import-csv-help">
          Os trades já aparecem no diário. Em ~10 segundos por trade você marca setup, contexto,
          emoção e se seguiu o plano — o suficiente para as métricas comportamentais. Textos longos e
          prints ficam para depois.
        </p>
      )}
      <div className="import-csv-result-actions">
        <button type="button" className="btn-cancel" onClick={onImportMore}>
          Importar outro arquivo
        </button>
        {canCategorize && typeof onCategorize === 'function' ? (
          <button type="button" className="btn-primario" onClick={onCategorize}>
            Categorizar agora
          </button>
        ) : (
          <button type="button" className="btn-primario" onClick={onClose}>
            Concluir
          </button>
        )}
      </div>
      {canCategorize && typeof onCategorize === 'function' ? (
        <button type="button" className="import-csv-result-later" onClick={onClose}>
          Deixar para depois
        </button>
      ) : null}
    </div>
  )
}

ImportProfitCsvResultStep.propTypes = {
  importedCount: PropTypes.number.isRequired,
  failedCount: PropTypes.number.isRequired,
  isPartialImport: PropTypes.bool.isRequired,
  canCategorize: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onImportMore: PropTypes.func.isRequired,
  onCategorize: PropTypes.func
}
