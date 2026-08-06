import { useCallback } from 'react'
import PropTypes from 'prop-types'
import { DollarSign, Info, Percent, Shield, ShieldCheck, TrendingDown } from 'lucide-react'

import { useToast } from '../Toast'
import { useNumericPreference } from '../../hooks/useNumericPreference'
import { parseDrawdownModePreference } from '../../utils/drawdownMode'
import { formatCurrency } from '../../utils/math/index'
import './SettingsOperacaoSection.css'

function resolveProtectionStatus(loaded, capital, dailyLimitPct) {
  if (!loaded) return { label: 'Carregando…', tone: 'neutral' }

  const hasCapital = capital > 0
  const hasLimit = dailyLimitPct > 0

  if (hasCapital && hasLimit) {
    return { label: 'Proteção ativa', tone: 'on' }
  }

  if (hasCapital || hasLimit) {
    return { label: 'Configuração parcial', tone: 'warn' }
  }

  return { label: 'Não configurado', tone: 'off' }
}

export default function SettingsOperacaoSection({ settings, loaded, savePreference }) {
  const toast = useToast()

  const persistPreference = useCallback(
    async (key, value) => {
      try {
        const ok = await savePreference(key, value)
        if (ok) {
          toast.success('Configuração salva.')
        } else {
          toast.error('Não foi possível salvar a configuração.')
        }
      } catch (error) {
        toast.error(error?.message || 'Erro ao salvar a configuração.')
      }
    },
    [savePreference, toast]
  )

  const capital = settings.account_capital ?? 0
  const dailyLimitPct = settings.daily_risk_limit_pct ?? 0
  const drawdownMode = parseDrawdownModePreference(settings.drawdown_mode)

  const capitalField = useNumericPreference({
    value: capital,
    onSave: (value) => persistPreference('account_capital', value)
  })

  const dailyLimitField = useNumericPreference({
    value: dailyLimitPct,
    onSave: (value) => persistPreference('daily_risk_limit_pct', value),
    max: 100
  })

  const toggleDrawdownMode = useCallback(() => {
    void persistPreference('drawdown_mode', !drawdownMode)
  }, [drawdownMode, persistPreference])

  const status = resolveProtectionStatus(loaded, capital, dailyLimitPct)
  const dailyLimitBrl = capital > 0 && dailyLimitPct > 0 ? (capital * dailyLimitPct) / 100 : 0
  const isBusy = !loaded

  return (
    <section className="settings-section operacao-panel">
      <div className="operacao-panel__card">
        <header className="operacao-panel__hero">
          <div className="operacao-panel__badge" aria-hidden="true">
            <Shield size={22} strokeWidth={1.75} />
          </div>

          <div className="operacao-panel__hero-text">
            <h2 className="operacao-panel__title">Capital &amp; Risco</h2>
            <p className="operacao-panel__subtitle">
              Parâmetros que alimentam drawdown, alertas no formulário e revisão diária.
            </p>
          </div>

          <span
            className={`operacao-panel__status operacao-panel__status--${status.tone}`}
            role="status"
          >
            <span className="operacao-panel__status-dot" aria-hidden="true" />
            {status.label}
          </span>
        </header>

        <p className="operacao-panel__lead">
          Defina o <strong>capital de referência</strong> da conta e o{' '}
          <strong>teto diário de risco</strong>. O app usa esses valores para calcular percentuais,
          alertar no registro de trades e avaliar sua disciplina ao fim do pregão.
        </p>

        <div className="operacao-panel__fields">
          <div className="operacao-panel__field">
            <label className="operacao-panel__label" htmlFor="cfg-capital">
              <DollarSign size={14} />
              Capital da conta
            </label>

            <div className="operacao-panel__input-wrap">
              <span className="operacao-panel__affix" aria-hidden="true">
                R$
              </span>
              <input
                id="cfg-capital"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="5.000,00"
                className="operacao-panel__input"
                disabled={isBusy}
                {...capitalField}
              />
            </div>

            <p className="operacao-panel__field-hint">
              Base para drawdown %, risco por operação e projeções de crescimento.
            </p>
          </div>

          <div className="operacao-panel__field">
            <label className="operacao-panel__label" htmlFor="cfg-daily-limit">
              <Percent size={14} />
              Limite diário de risco
            </label>

            <div className="operacao-panel__input-wrap operacao-panel__input-wrap--pct">
              <input
                id="cfg-daily-limit"
                type="number"
                min="0"
                max="100"
                step="0.1"
                inputMode="decimal"
                placeholder="2"
                className="operacao-panel__input"
                disabled={isBusy}
                {...dailyLimitField}
              />
              <span
                className="operacao-panel__affix operacao-panel__affix--suffix"
                aria-hidden="true"
              >
                %
              </span>
            </div>

            <p className="operacao-panel__field-hint">
              Soma dos riscos planejados (1R) no mesmo dia. Use <strong>0</strong> para desligar o
              alerta no formulário.
            </p>
          </div>
        </div>

        {dailyLimitBrl > 0 ? (
          <div className="operacao-panel__summary" role="status">
            <ShieldCheck size={18} aria-hidden="true" />
            <div className="operacao-panel__summary-text">
              <span className="operacao-panel__summary-label">Limite diário equivalente</span>
              <strong className="operacao-panel__summary-value">
                {formatCurrency(dailyLimitBrl)}
              </strong>
              <span className="operacao-panel__summary-detail">
                {dailyLimitPct}% de {formatCurrency(capital)}
              </span>
            </div>
          </div>
        ) : (
          <p className="operacao-panel__empty-summary">
            Preencha capital e limite diário para ver o teto em reais.
          </p>
        )}

        <div className="operacao-panel__drawdown">
          <div className="operacao-panel__drawdown-copy">
            <span className="operacao-panel__drawdown-label">
              <TrendingDown size={14} aria-hidden="true" />
              Modo drawdown
            </span>
            <p className="operacao-panel__field-hint">
              Reduz o pedido de diário rico no Diário enquanto você recupera. Soft opt-in — nunca
              obriga preenchimento.
            </p>
          </div>
          <button
            type="button"
            className={`operacao-panel__switch ${drawdownMode ? 'is-on' : ''}`}
            role="switch"
            aria-checked={drawdownMode}
            aria-label="Ativar ou desativar modo drawdown"
            disabled={isBusy}
            onClick={toggleDrawdownMode}
          >
            <span className="operacao-panel__switch-thumb" aria-hidden="true" />
            <span className="operacao-panel__switch-text">
              {drawdownMode ? 'Ativo' : 'Desligado'}
            </span>
          </button>
        </div>

        <p className="operacao-panel__footnote">
          <Info size={14} aria-hidden="true" />
          <span>
            As alterações são salvas automaticamente ao sair do campo (Tab ou clique fora).
          </span>
        </p>
      </div>
    </section>
  )
}

SettingsOperacaoSection.propTypes = {
  settings: PropTypes.object.isRequired,
  loaded: PropTypes.bool.isRequired,
  savePreference: PropTypes.func.isRequired
}
