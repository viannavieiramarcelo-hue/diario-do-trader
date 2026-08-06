import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { SkipForward, Tags } from 'lucide-react'

import { useTrades } from '../../hooks/useTrades'
import { isTradeIncomplete } from '../../utils/tradeFilters'
import TradeQuickComplete from '../TradeQuickComplete'

/**
 * Após importar o CSV: categoriza os trades importados um a um (caminho rápido).
 */
export default function ImportProfitCsvCategorizeStep({ importedIds, onClose }) {
  const { trades, isLoading } = useTrades()
  const [index, setIndex] = useState(0)
  const [skippedIds, setSkippedIds] = useState(() => new Set())

  const queue = useMemo(() => {
    if (!importedIds?.length) return []
    const idSet = new Set(importedIds)
    return trades.filter(
      (t) => idSet.has(t.id) && isTradeIncomplete(t) && !skippedIds.has(t.id)
    )
  }, [importedIds, skippedIds, trades])

  const safeIndex = queue.length === 0 ? 0 : Math.min(index, queue.length - 1)
  const current = queue[safeIndex] || null
  const doneCount = Math.max(0, (importedIds?.length || 0) - queue.length)
  const total = importedIds?.length || 0

  if (isLoading && queue.length === 0 && skippedIds.size === 0) {
    return (
      <div className="import-csv-body import-csv-body--categorize">
        <div className="spinner import-csv-categorize-spinner" />
        <p className="import-csv-help">Carregando trades importados…</p>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="import-csv-body import-csv-body--categorize">
        <Tags size={48} className="import-csv-success-icon" aria-hidden />
        <h3>
          {doneCount > 0
            ? 'Sinal comportamental completo'
            : 'Nenhum trade pendente para categorizar'}
        </h3>
        <p className="import-csv-help">
          {doneCount > 0
            ? `${doneCount} de ${total} trade(s) já têm o sinal comportamental. O diário rico (textos/print) fica para quando houver energia.`
            : 'Os trades importados já estão no diário.'}
        </p>
        <div className="import-csv-result-actions">
          <button type="button" className="btn-primario" onClick={onClose}>
            Concluir
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="import-csv-body import-csv-body--categorize">
      <div className="import-csv-categorize-head">
        <h3>Categorizar importados</h3>
        <p className="import-csv-help">
          Pendente {safeIndex + 1} de {queue.length}
          {total > 0 ? ` · ${doneCount}/${total} prontos` : ''}
        </p>
        <p className="import-csv-categorize-meta">
          <strong>{current.ativo || '—'}</strong>
          {current.datetime_entrada ? ` · ${current.datetime_entrada}` : ''}
        </p>
      </div>

      <TradeQuickComplete trade={current} showHeader />

      <div className="import-csv-result-actions">
        <button
          type="button"
          className="btn-cancel import-csv-skip-btn"
          onClick={() => {
            setSkippedIds((prev) => {
              const next = new Set(prev)
              next.add(current.id)
              return next
            })
            setIndex(safeIndex)
          }}
        >
          <SkipForward size={14} aria-hidden />
          Pular este
        </button>
        <button type="button" className="btn-primario" onClick={onClose}>
          Concluir
        </button>
      </div>
    </div>
  )
}

ImportProfitCsvCategorizeStep.propTypes = {
  importedIds: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number]))
    .isRequired,
  onClose: PropTypes.func.isRequired
}
