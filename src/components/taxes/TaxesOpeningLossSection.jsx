import PropTypes from 'prop-types'
import { History, Info, TrendingDown } from 'lucide-react'

import { useNumericPreference } from '../../hooks/useNumericPreference'
import { formatCurrency } from '../../utils/math/index'
import './TaxesOpeningLossSection.css'

export default function TaxesOpeningLossSection({
  dayTradeLoss,
  swingTradeLoss,
  loaded,
  onSaveDayTrade,
  onSaveSwingTrade,
  accumulatedLoss
}) {
  const dayTradeField = useNumericPreference({
    value: dayTradeLoss,
    onSave: onSaveDayTrade
  })

  const swingTradeField = useNumericPreference({
    value: swingTradeLoss,
    onSave: onSaveSwingTrade
  })

  const hasCredit = accumulatedLoss.total > 0

  return (
    <section className="taxes-opening-loss" aria-labelledby="taxes-opening-loss-title">
      <header className="taxes-opening-loss__hero">
        <div className="taxes-opening-loss__badge" aria-hidden="true">
          <History size={20} strokeWidth={1.75} />
        </div>

        <div className="taxes-opening-loss__hero-text">
          <h2 id="taxes-opening-loss-title" className="taxes-opening-loss__title">
            Saldo anterior à plataforma
          </h2>
          <p className="taxes-opening-loss__subtitle">
            Informe prejuízos acumulados de meses anteriores ao Diário do Trader. Eles entram na
            compensação automática dos próximos lucros tributáveis.
          </p>
        </div>

        <span
          className={`taxes-opening-loss__status ${hasCredit ? 'is-active' : ''}`}
          role="status"
        >
          <TrendingDown size={13} aria-hidden="true" />
          {hasCredit ? 'Crédito fiscal ativo' : 'Sem saldo inicial'}
        </span>
      </header>

      <div className="taxes-opening-loss__note" role="note">
        <Info size={14} aria-hidden="true" />
        <p>
          Day Trade e Swing Trade acumulam prejuízo <strong>separadamente</strong>, conforme a
          legislação. O valor informado aqui é somado ao histórico gerado pelos seus trades na
          plataforma.
        </p>
      </div>

      <div className="taxes-opening-loss__fields">
        <div className="taxes-opening-loss__field">
          <label className="taxes-opening-loss__label" htmlFor="taxes-opening-dt">
            Prejuízo Day Trade
          </label>
          <div className="taxes-opening-loss__input-wrap">
            <span className="taxes-opening-loss__prefix">R$</span>
            <input
              id="taxes-opening-dt"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              className="taxes-opening-loss__input"
              placeholder="0,00"
              disabled={!loaded}
              {...dayTradeField}
            />
          </div>
          <span className="taxes-opening-loss__hint">Compensa lucros tributáveis a 20%</span>
        </div>

        <div className="taxes-opening-loss__field">
          <label className="taxes-opening-loss__label" htmlFor="taxes-opening-st">
            Prejuízo Swing Trade
          </label>
          <div className="taxes-opening-loss__input-wrap">
            <span className="taxes-opening-loss__prefix">R$</span>
            <input
              id="taxes-opening-st"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              className="taxes-opening-loss__input"
              placeholder="0,00"
              disabled={!loaded}
              {...swingTradeField}
            />
          </div>
          <span className="taxes-opening-loss__hint">Compensa lucros tributáveis a 15%</span>
        </div>
      </div>

      {hasCredit && (
        <footer className="taxes-opening-loss__footer">
          <div className="taxes-opening-loss__breakdown">
            <span>
              Day Trade: <strong>{formatCurrency(accumulatedLoss.dayTrade)}</strong>
            </span>
            <span className="taxes-opening-loss__dot" aria-hidden="true" />
            <span>
              Swing: <strong>{formatCurrency(accumulatedLoss.swingTrade)}</strong>
            </span>
          </div>
          <span className="taxes-opening-loss__total">
            Total disponível: {formatCurrency(accumulatedLoss.total)}
          </span>
        </footer>
      )}
    </section>
  )
}

TaxesOpeningLossSection.propTypes = {
  dayTradeLoss: PropTypes.number.isRequired,
  swingTradeLoss: PropTypes.number.isRequired,
  loaded: PropTypes.bool.isRequired,
  onSaveDayTrade: PropTypes.func.isRequired,
  onSaveSwingTrade: PropTypes.func.isRequired,
  accumulatedLoss: PropTypes.shape({
    total: PropTypes.number.isRequired,
    dayTrade: PropTypes.number.isRequired,
    swingTrade: PropTypes.number.isRequired
  }).isRequired
}
