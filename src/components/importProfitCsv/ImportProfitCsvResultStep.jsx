import PropTypes from 'prop-types'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'

import { PROFIT_CSV_PARTIAL_ERROR_POLICY } from '@shared/import/profitCsvPolicy'

export default function ImportProfitCsvResultStep({
  importedCount,
  failedCount,
  isPartialImport,
  onClose,
  onImportMore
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
          Os trades já aparecem no seu diário. Abra cada um para adicionar contexto, execução e
          aprendizado pelo ATLAS. Informe os custos de cada pregão pelo chip «Custos» no cabeçalho
          do dia — o<strong> IRRF é recalculado automaticamente</strong> conforme você ajusta os
          custos.
        </p>
      )}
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

ImportProfitCsvResultStep.propTypes = {
  importedCount: PropTypes.number.isRequired,
  failedCount: PropTypes.number.isRequired,
  isPartialImport: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onImportMore: PropTypes.func.isRequired
}
