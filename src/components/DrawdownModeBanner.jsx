import PropTypes from 'prop-types'
import { TrendingDown } from 'lucide-react'

import './DrawdownModeBanner.css'

/**
 * Faixa discreta sob o header do Diário: soft opt-in / status do modo drawdown.
 */
export default function DrawdownModeBanner({
  enabled,
  eligible,
  daysInDrawdown,
  drawdownPct,
  diagnosis,
  onEnable,
  onDisable
}) {
  const days = Number(daysInDrawdown)
  const pct = Number(drawdownPct)
  const daysLabel =
    Number.isFinite(days) && days >= 0
      ? days === 1
        ? '1 dia'
        : `${days} dias`
      : null
  const pctLabel = Number.isFinite(pct) && pct > 0 ? `−${pct}%` : null

  if (enabled) {
    return (
      <aside
        className="drawdown-mode-banner drawdown-mode-banner--active"
        role="status"
        aria-label="Modo drawdown ativo"
      >
        <div className="drawdown-mode-banner__main">
          <span className="drawdown-mode-banner__icon" aria-hidden="true">
            <TrendingDown size={16} strokeWidth={2.25} />
          </span>
          <div className="drawdown-mode-banner__copy">
            <p className="drawdown-mode-banner__title">
              Modo drawdown ativo
              {daysLabel || pctLabel ? (
                <span className="drawdown-mode-banner__meta">
                  {daysLabel}
                  {daysLabel && pctLabel ? ' · ' : ''}
                  {pctLabel}
                </span>
              ) : null}
            </p>
            <p className="drawdown-mode-banner__diagnosis">{diagnosis}</p>
            <p className="drawdown-mode-banner__hint">
              Diário rico fica opcional. Use «Completar em 10s» só se quiser.
            </p>
          </div>
        </div>
        <div className="drawdown-mode-banner__actions">
          <button
            type="button"
            className="drawdown-mode-banner__btn drawdown-mode-banner__btn--ghost"
            onClick={() => void onDisable?.()}
          >
            Desativar
          </button>
        </div>
      </aside>
    )
  }

  if (!eligible) return null

  return (
    <aside
      className="drawdown-mode-banner"
      role="region"
      aria-label="Sugestão de modo drawdown"
    >
      <div className="drawdown-mode-banner__main">
        <span className="drawdown-mode-banner__icon" aria-hidden="true">
          <TrendingDown size={16} strokeWidth={2.25} />
        </span>
        <div className="drawdown-mode-banner__copy">
          <p className="drawdown-mode-banner__title">
            Drawdown em curso
            {daysLabel || pctLabel ? (
              <span className="drawdown-mode-banner__meta">
                {daysLabel}
                {daysLabel && pctLabel ? ' · ' : ''}
                {pctLabel}
              </span>
            ) : null}
          </p>
          <p className="drawdown-mode-banner__diagnosis">{diagnosis}</p>
          <p className="drawdown-mode-banner__hint">
            Ative o modo para reduzir o pedido de diário rico enquanto recupera.
          </p>
        </div>
      </div>
      <div className="drawdown-mode-banner__actions">
        <button
          type="button"
          className="drawdown-mode-banner__btn"
          onClick={() => void onEnable?.()}
        >
          Ativar modo drawdown
        </button>
      </div>
    </aside>
  )
}

DrawdownModeBanner.propTypes = {
  enabled: PropTypes.bool.isRequired,
  eligible: PropTypes.bool.isRequired,
  daysInDrawdown: PropTypes.number,
  drawdownPct: PropTypes.number,
  diagnosis: PropTypes.string.isRequired,
  onEnable: PropTypes.func,
  onDisable: PropTypes.func
}
