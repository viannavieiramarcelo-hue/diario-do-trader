import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { ClipboardList } from 'lucide-react'

import {
  AUDIT_LOG_RETENTION_DAYS,
  formatAuditTimestamp,
  getAuditActionLabel,
  summarizeAuditMetadata
} from '@shared/audit/auditActions.js'
import { getMyAuditLog } from '../../services/auditService'

function SettingsAuditLogSection({ loaded }) {
  const [entries, setEntries] = useState([])
  const [loadError, setLoadError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!loaded) return

    let active = true
    setIsLoading(true)
    setLoadError(null)

    getMyAuditLog(30)
      .then((result) => {
        if (!active) return
        if (result.success) {
          setEntries(Array.isArray(result.data) ? result.data : [])
          return
        }
        setLoadError(result.message || 'Falha ao carregar trilha de auditoria.')
      })
      .catch((err) => {
        if (!active) return
        setLoadError(err?.message || 'Falha ao carregar trilha de auditoria.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [loaded])

  return (
    <section className="settings-section">
      <div className="settings-section-header">
        <ClipboardList size={16} />
        <span>Trilha de auditoria</span>
      </div>

      <div className="settings-card settings-audit-card">
        <p className="settings-desc settings-audit-intro">
          Registro das ações relevantes na sua conta (operações, exportações, importações e
          alterações administrativas). Retidos por {AUDIT_LOG_RETENTION_DAYS} dias para compliance.
        </p>

        {loadError && (
          <div className="settings-load-error" role="alert">
            {loadError}
          </div>
        )}

        {isLoading && <p className="settings-audit-empty">Carregando eventos...</p>}

        {!isLoading && !loadError && entries.length === 0 && (
          <p className="settings-audit-empty">Nenhum evento registrado ainda.</p>
        )}

        {!isLoading && entries.length > 0 && (
          <ul className="settings-audit-list">
            {entries.map((entry) => {
              const details = summarizeAuditMetadata(entry.metadata)
              return (
                <li key={entry.id} className="settings-audit-item">
                  <div className="settings-audit-item__main">
                    <strong>{getAuditActionLabel(entry.action)}</strong>
                    {details ? (
                      <span className="settings-audit-item__details">{details}</span>
                    ) : null}
                  </div>
                  <time className="settings-audit-item__time" dateTime={entry.created_at}>
                    {formatAuditTimestamp(entry.created_at)}
                  </time>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

SettingsAuditLogSection.propTypes = {
  loaded: PropTypes.bool.isRequired
}

export default SettingsAuditLogSection
