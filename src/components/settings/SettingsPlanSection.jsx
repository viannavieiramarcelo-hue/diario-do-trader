import PropTypes from 'prop-types'
import { Sparkles } from 'lucide-react'

import {
  FEATURE_KEYS,
  PLAN_FEATURE_ROWS,
  PLAN_IDS
} from '@shared/plans/planCatalog.js'
import { usePlan } from '../../hooks/usePlan'

function formatFeatureCell(value) {
  if (value === true) return 'Incluído'
  if (value === false) return '—'
  return String(value)
}

export default function SettingsPlanSection({ loaded }) {
  const { planId, planLabel, planDefinition, isFree, isLoading } = usePlan()

  return (
    <section className="settings-section">
      <div className="settings-section-header">
        <Sparkles size={16} />
        <span>Plano e recursos</span>
      </div>

      <div className="settings-card settings-plan-card">
        <div className="settings-profile-row">
          <span className="settings-profile-label">Plano atual</span>
          <span className="settings-profile-badge">{planLabel}</span>
        </div>

        <p className="backup-desc settings-plan-description">{planDefinition.description}</p>

        <div className="settings-plan-table-wrap">
          <table className="settings-plan-table">
            <thead>
              <tr>
                <th scope="col">Recurso</th>
                <th scope="col">Gratuito</th>
                <th scope="col">Pro</th>
              </tr>
            </thead>
            <tbody>
              {PLAN_FEATURE_ROWS.map((row) => (
                <tr
                  key={row.key}
                  className={
                    row.key === FEATURE_KEYS.IMPORT_PROFIT_CSV && isFree
                      ? 'settings-plan-row--highlight'
                      : undefined
                  }
                >
                  <th scope="row">{row.label}</th>
                  <td>{formatFeatureCell(row.free)}</td>
                  <td>{formatFeatureCell(row.pro)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isFree && loaded && !isLoading && (
          <p className="settings-plan-upgrade-note">
            Upgrade para Pro em breve. A importação Profit CSV será ativada após a integração de
            pagamentos. O ATLAS continua via sua chave Google em qualquer plano.
          </p>
        )}

        {planId === PLAN_IDS.PRO && (
          <p className="settings-plan-upgrade-note settings-plan-upgrade-note--pro">
            Você tem acesso aos recursos Pro desta tabela.
          </p>
        )}
      </div>
    </section>
  )
}

SettingsPlanSection.propTypes = {
  loaded: PropTypes.bool.isRequired
}
