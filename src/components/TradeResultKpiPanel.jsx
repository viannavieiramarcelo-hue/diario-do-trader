import PropTypes from 'prop-types'
import * as Icons from './Icons'
import { formatCurrency } from '../utils/math'
import {
  calculateTradeResult,
  calculateRMultiple,
  calculateRiskValue
} from '../utils/math/tradeResult'
import './TradeResultKpiPanel.css'

/**
 * TradeResultKpiPanel
 *
 * Mostra o resultado realizado do trade em tempo real, conforme o trader
 * preenche os campos. Para o uso pós-pregão, este painel funciona como
 * "auditoria mental": o trader confirma o R-múltiplo que lembra ter feito.
 *
 * Mostra:
 *   - Resultado bruto em R$
 *   - Resultado em pontos
 *   - R-múltiplo (apenas se stop preenchido — purista)
 *   - % do capital (apenas se capital configurado)
 *
 * Estados vazios são informativos, não silenciosos com "—".
 */
export default function TradeResultKpiPanel({ form, accountCapital = 0 }) {
  const hasEntry = Boolean(form.preco_entrada)
  const hasExit = Boolean(form.preco_saida)
  const hasStop = Boolean(form.preco_stop)
  const hasInputs = hasEntry && Boolean(form.qtd_contratos) && Boolean(form.valor_tick)

  const result = calculateTradeResult(form)
  const rMultiple = calculateRMultiple(form)
  const capital = Number(accountCapital) || 0

  const showPanel = hasExit && hasInputs

  // % do capital sobre o resultado líquido
  const pctOfCapital =
    capital > 0 && result.isFechado && Math.abs(result.liquidoFiscal) > 0
      ? (result.liquidoFiscal / capital) * 100
      : null

  // R-múltiplo planejado (alvo/stop) — útil para comparar com o realizado
  const riskBrl = hasStop ? calculateRiskValue(form) : 0
  const showLiquido =
    result.isFechado && Math.abs(result.liquidoFiscal - result.bruto) > 0.005

  // Classes semânticas conforme sinal do resultado
  const resultTone = !result.isFechado
    ? 'is-muted'
    : result.bruto > 0
      ? 'is-profit'
      : result.bruto < 0
        ? 'is-loss'
        : 'is-muted'

  const rTone =
    rMultiple.isValid && rMultiple.value != null
      ? rMultiple.value > 0
        ? 'is-profit'
        : rMultiple.value < 0
          ? 'is-loss'
          : 'is-muted'
      : 'is-muted'

  return (
    <div className="trade-result-panel">
      <div className="trade-result-panel__header">
        <Icons.Target /> Resultado Realizado
      </div>

      {!showPanel && (
        <div className="trade-result-panel__empty">
          <Icons.Info />
          <span>
            {!hasExit
              ? 'Preencha o preço de saída para ver o resultado do trade.'
              : 'Preencha entrada, quantidade e valor do tick para calcular.'}
          </span>
        </div>
      )}

      {showPanel && (
        <>
          <div className="trade-result-panel__grid">
            <div className={`trade-result-kpi ${resultTone}`}>
              <span className="trade-result-kpi__label">Líquido operacional</span>
              <span className="trade-result-kpi__value">{formatCurrency(result.liquidoFiscal)}</span>
              {showLiquido && (
                <span className="trade-result-kpi__sub">
                  Bruto: {formatCurrency(result.bruto)} · IRRF do dia no Diário
                </span>
              )}
            </div>

            <div className={`trade-result-kpi ${resultTone}`}>
              <span className="trade-result-kpi__label">Resultado em pts.</span>
              <span className="trade-result-kpi__value">
                {result.pontos > 0 ? '+' : ''}
                {result.pontos} pts
              </span>
            </div>

            <div className={`trade-result-kpi ${rTone}`}>
              <span className="trade-result-kpi__label">R-Múltiplo</span>
              <span className="trade-result-kpi__value">
                {rMultiple.isValid && rMultiple.value != null
                  ? `${rMultiple.value > 0 ? '+' : ''}${rMultiple.value.toFixed(2)}R`
                  : '—'}
              </span>
              {!rMultiple.isValid && hasExit && (
                <span className="trade-result-kpi__sub">
                  {hasStop ? 'Stop inválido' : 'Preencha o stop'}
                </span>
              )}
            </div>

            <div className="trade-result-kpi">
              <span className="trade-result-kpi__label">% do capital</span>
              <span className="trade-result-kpi__value">
                {pctOfCapital != null
                  ? `${pctOfCapital > 0 ? '+' : ''}${pctOfCapital.toFixed(2)}%`
                  : capital <= 0
                    ? 'Configure capital'
                    : '—'}
              </span>
            </div>
          </div>

          {rMultiple.isValid && rMultiple.value != null && riskBrl > 0 && (
            <p className="trade-result-panel__footnote">
              1R do trade: <strong>{formatCurrency(riskBrl)}</strong>
              {' · '}
              {rMultiple.value >= 1
                ? 'Trade respeitou a razão risco/retorno mínima.'
                : rMultiple.value > 0
                  ? 'Lucro menor que 1R — revise saída antecipada.'
                  : 'Stop atingido ou saída no prejuízo.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}

TradeResultKpiPanel.propTypes = {
  form: PropTypes.object.isRequired,
  accountCapital: PropTypes.number
}
