import PropTypes from 'prop-types'
import { CheckCircle2 } from 'lucide-react'

export default function ImportProfitCsvResultStep({ importedCount, onClose, onImportMore }) {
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

ImportProfitCsvResultStep.propTypes = {
  importedCount: PropTypes.number.isRequired,
  onClose: PropTypes.func.isRequired,
  onImportMore: PropTypes.func.isRequired
}
