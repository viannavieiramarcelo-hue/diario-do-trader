import PropTypes from 'prop-types'
import { Upload, Loader2 } from 'lucide-react'

import { PROFIT_CSV_MAX_IMPORT_ROWS } from '@shared/import/profitCsvPolicy'

export default function ImportProfitCsvSelectStep({ onSelectFile, isProcessing }) {
  return (
    <div className="import-csv-body">
      <div className="import-csv-dropzone">
        <Upload size={48} className="import-csv-dropzone__icon" />
        <h3>Selecione o relatório CSV do Profit Pro</h3>
        <p className="import-csv-help">
          Aceitamos o relatório padrão exportado pela plataforma Profit. Os trades aparecerão em uma
          tela de pré-visualização para você confirmar antes de importar. Limite de{' '}
          <strong>{PROFIT_CSV_MAX_IMPORT_ROWS} trades</strong> por arquivo.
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
          <li>IRRF estimado em 1% do lucro bruto (recalculado ao informar os custos do dia)</li>
        </ul>
        <h4>O que não será importado:</h4>
        <ul>
          <li>Contexto, execução e aprendizado (preencha pelo ATLAS depois)</li>
          <li>Stop, alvo e mídia (edite cada trade manualmente)</li>
          <li>Custos do dia (informe pelo chip «Custos» no cabeçalho de cada pregão do Diário)</li>
          <li>Operações em aberto (sem fechamento)</li>
        </ul>
      </div>
    </div>
  )
}

ImportProfitCsvSelectStep.propTypes = {
  onSelectFile: PropTypes.func.isRequired,
  isProcessing: PropTypes.bool.isRequired
}
