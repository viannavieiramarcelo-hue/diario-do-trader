import { createPortal } from 'react-dom'
import PropTypes from 'prop-types'
import { FileText, X } from 'lucide-react'

import { useImportProfitCsv } from '../hooks/useImportProfitCsv'
import { IMPORT_CSV_STEP } from './importProfitCsv/constants'
import ImportProfitCsvCategorizeStep from './importProfitCsv/ImportProfitCsvCategorizeStep'
import ImportProfitCsvPreviewStep from './importProfitCsv/ImportProfitCsvPreviewStep'
import ImportProfitCsvResultStep from './importProfitCsv/ImportProfitCsvResultStep'
import ImportProfitCsvSelectStep from './importProfitCsv/ImportProfitCsvSelectStep'
import './ImportProfitCsvModal.css'

export default function ImportProfitCsvModal({ isOpen, onClose, onImported }) {
  const {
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
  } = useImportProfitCsv({ isOpen, onClose, onImported })

  if (!isOpen) return null

  return createPortal(
    <div className="import-csv-overlay" role="dialog" aria-modal="true">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="import-csv-file-input"
        onChange={handleFileInputChange}
        tabIndex={-1}
        aria-hidden="true"
      />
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

        {step === IMPORT_CSV_STEP.SELECT && (
          <ImportProfitCsvSelectStep onSelectFile={handleSelectFile} isProcessing={isProcessing} />
        )}

        {step === IMPORT_CSV_STEP.PREVIEW && parseResult && previewStats && (
          <ImportProfitCsvPreviewStep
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

        {step === IMPORT_CSV_STEP.RESULT && (
          <ImportProfitCsvResultStep
            importedCount={importedCount}
            failedCount={failedCount}
            isPartialImport={isPartialImport}
            canCategorize={importedIds.length > 0}
            onClose={onClose}
            onImportMore={resetState}
            onCategorize={goToCategorize}
          />
        )}

        {step === IMPORT_CSV_STEP.CATEGORIZE && (
          <ImportProfitCsvCategorizeStep importedIds={importedIds} onClose={onClose} />
        )}
      </div>
    </div>,
    document.body
  )
}

ImportProfitCsvModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onImported: PropTypes.func
}
