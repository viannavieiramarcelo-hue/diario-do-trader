import PropTypes from 'prop-types'
import { calculateRiskValue } from '../utils/math/tradeResult'
import { formatCurrency } from '../utils/math'
import { OP_BUY } from '../utils/constants'
import * as Icons from './Icons'
import './TradeRiskPanel.css'

/**
 * Painel MVP: risco 1R (R$), % do capital, 1R normalizado, alertas de stop e limite diário.
 */
export default function TradeRiskPanel({
  form,
  accountCapital = 0,
  dailyRiskLimitPct = 0,
  otherDayRiskBrl = 0,
  riskDayKey = '',
  riskDayLabel = ''
}) {
  const riskBrl = calculateRiskValue(form)
  const pEntrada = Number(form.preco_entrada) || 0
  const pStop = Number(form.preco_stop) || 0
  const pts = pEntrada && pStop ? Math.abs(pEntrada - pStop) : 0

  const persistedBrl =
    form.risco_planejado_brl != null && form.risco_planejado_brl !== ''
      ? Number(form.risco_planejado_brl)
      : null
  const persistedPts =
    form.risco_pts_ate_stop != null && form.risco_pts_ate_stop !== ''
      ? Number(form.risco_pts_ate_stop)
      : null
  const hasPersisted =
    persistedBrl != null && !Number.isNaN(persistedBrl) && persistedBrl > 0
  const snapshotDrift =
    hasPersisted &&
    riskBrl > 0 &&
    (Math.abs(persistedBrl - riskBrl) > 0.01 || (persistedPts != null && Math.abs(persistedPts - pts) > 0.01))
  const capital = Number(accountCapital) || 0
  const pctOfCapital = capital > 0 && riskBrl > 0 ? (riskBrl / capital) * 100 : null
  const limitPct = Number(dailyRiskLimitPct) || 0
  const other = Number(otherDayRiskBrl) || 0
  const totalDayBrl = riskBrl > 0 ? other + riskBrl : other
  const dayPct = capital > 0 && totalDayBrl > 0 ? (totalDayBrl / capital) * 100 : null

  let stopSideWarning = null
  if (pStop && pEntrada) {
    if (form.tipo_operacao === OP_BUY && pStop >= pEntrada) {
      stopSideWarning = 'Em compra, o stop costuma ficar abaixo do preço de entrada.'
    } else if (form.tipo_operacao !== OP_BUY && pStop <= pEntrada) {
      stopSideWarning = 'Em venda, o stop costuma ficar acima do preço de entrada.'
    }
  }

  const highSingle = pctOfCapital != null && pctOfCapital >= 3
  const overDaily =
    limitPct > 0 && dayPct != null && dayPct > limitPct + 0.0001

  const hasInputs = Boolean(form.preco_entrada && form.preco_stop && form.valor_tick && form.qtd_contratos)

  return (
    <div className="trade-risk-panel">
      <div className="trade-risk-panel__header">
        <Icons.Activity />
        <span>Risco planejado (1R)</span>
      </div>

      <div className="trade-risk-panel__grid">
        <div className="trade-risk-kpi">
          <span className="trade-risk-kpi__label">1R em R$</span>
          <span className="trade-risk-kpi__value">{riskBrl > 0 ? formatCurrency(riskBrl) : '—'}</span>
        </div>
        <div className="trade-risk-kpi">
          <span className="trade-risk-kpi__label">Até o stop</span>
          <span className="trade-risk-kpi__value">{pts > 0 ? `${pts} pts` : '—'}</span>
        </div>
        <div className="trade-risk-kpi">
          <span className="trade-risk-kpi__label">% do capital</span>
          <span className="trade-risk-kpi__value">
            {pctOfCapital != null ? `${pctOfCapital.toFixed(2)}%` : capital <= 0 ? 'Configure o capital' : '—'}
          </span>
        </div>
        <div className="trade-risk-kpi">
          <span className="trade-risk-kpi__label">Unidade R</span>
          <span className="trade-risk-kpi__value trade-risk-kpi__value--muted">1,0 R = este 1R</span>
        </div>
      </div>

      <p className="trade-risk-panel__footnote">
        Dia da entrada (limite diário): <strong>{riskDayLabel || riskDayKey}</strong>
        {limitPct > 0 && dayPct != null && (
          <>
            {' '}
            · Soma 1R no dia: <strong>{formatCurrency(totalDayBrl)}</strong> ({dayPct.toFixed(2)}% do capital; limite{' '}
            {limitPct}%)
          </>
        )}
      </p>

      {hasPersisted && (
        <div className={`trade-risk-alert ${snapshotDrift ? 'trade-risk-alert--warn' : 'trade-risk-alert--info'}`}>
          {snapshotDrift ? <Icons.AlertTriangle /> : <Icons.Info />}
          <span>
            Última gravação no banco: <strong>{formatCurrency(persistedBrl)}</strong>
            {persistedPts != null && !Number.isNaN(persistedPts) ? (
              <>
                {' '}
                ({persistedPts} pts até o stop)
              </>
            ) : null}
            . Com os valores atuais: <strong>{formatCurrency(riskBrl)}</strong>
            {snapshotDrift
              ? '. Ao salvar, o snapshot será atualizado para refletir esta operação.'
              : '.'}
          </span>
        </div>
      )}

      {!hasInputs && (
        <div className="trade-risk-alert trade-risk-alert--info">
          <Icons.Info />
          <span>Preencha entrada, stop, valor do tick e quantidade para ver o risco em R$.</span>
        </div>
      )}

      {stopSideWarning && (
        <div className="trade-risk-alert trade-risk-alert--warn">
          <Icons.AlertTriangle />
          <span>{stopSideWarning}</span>
        </div>
      )}

      {highSingle && !overDaily && (
        <div className="trade-risk-alert trade-risk-alert--warn">
          <Icons.AlertTriangle />
          <span>
            Este 1R representa {pctOfCapital.toFixed(2)}% do capital. Avalie tamanho da posição ou largura do stop.
          </span>
        </div>
      )}

      {overDaily && (
        <div className="trade-risk-alert trade-risk-alert--danger">
          <Icons.AlertTriangle />
          <span>
            Limite diário ({limitPct}% do capital): com esta operação a soma do dia ({dayPct.toFixed(2)}%) ultrapassa o
            limite configurado em Configurações.
          </span>
        </div>
      )}

      {capital <= 0 && riskBrl > 0 && (
        <div className="trade-risk-alert trade-risk-alert--info">
          <Icons.Info />
          <span>Defina o capital da conta em Configurações para ver % e o limite diário em contexto.</span>
        </div>
      )}
    </div>
  )
}

TradeRiskPanel.propTypes = {
  form: PropTypes.object.isRequired,
  accountCapital: PropTypes.number,
  dailyRiskLimitPct: PropTypes.number,
  otherDayRiskBrl: PropTypes.number,
  riskDayKey: PropTypes.string,
  riskDayLabel: PropTypes.string
}
