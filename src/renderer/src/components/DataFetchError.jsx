import PropTypes from 'prop-types'
import { AlertTriangle } from 'lucide-react'
import './DataFetchError.css'

/**
 * Estado de falha ao carregar dados (lista de trades, stats, etc.)
 * com mensagem clara e ação de retry — alinhado Diário + Performance.
 */
function DataFetchError({
  title = 'Não foi possível carregar os dados',
  message,
  onRetry,
  retryLabel = 'Tentar novamente'
}) {
  return (
    <div className="data-fetch-error" role="alert">
      <AlertTriangle className="data-fetch-error-icon" aria-hidden />
      <h2 className="data-fetch-error-title">{title}</h2>
      {message ? <p className="data-fetch-error-msg">{message}</p> : null}
      {onRetry ? (
        <button type="button" className="data-fetch-error-retry" onClick={onRetry}>
          {retryLabel}
        </button>
      ) : null}
    </div>
  )
}

DataFetchError.propTypes = {
  title: PropTypes.string,
  message: PropTypes.string,
  onRetry: PropTypes.func,
  retryLabel: PropTypes.string
}

export default DataFetchError
