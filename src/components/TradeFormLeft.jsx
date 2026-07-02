import PropTypes from 'prop-types'
import {
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  XCircle
} from 'lucide-react'
import SetupAutocomplete from './SetupAutocomplete'
import EmotionalStateChips from './EmotionalStateChips'

import {
  ASSET_TYPES,
  CHART_TIMEFRAMES,
  EMOTIONAL_STATES,
  MARKET_CONTEXT_OPTIONS,
  OP_BUY,
  OP_SELL,
  calculateRiskValue,
  formatCurrency,
  toSafeNumber
} from '../utils'
import { calculateDuration, toLocalDateKey } from '../utils/date'
import { isSeguiuPlanoNao, isSeguiuPlanoSim } from '@shared/trade/seguiuPlano.js'
import './TradeFormExecution.css'
import './TradeFormOperation.css'
import './TradeFormConfig.css'
import './TradeFormTiming.css'
import './TradeFormRisk.css'
import './TradeFormDiscipline.css'

const NOOP = () => {}

export default function TradeFormLeft({
  form,
  handleChange,
  handleAssetBlur,
  setForm,
  errors = {},
  onFieldBlur = NOOP
}) {
  const handleBlur = (e) => {
    onFieldBlur(e.target.name, e.target.value)
  }
  const errorClass = (field) => (errors[field] ? 'has-error' : '')
  const renderError = (field) =>
    errors[field] ? (
      <span className="field-error" role="alert">
        {errors[field]}
      </span>
    ) : null

  const isLong = form.tipo_operacao === OP_BUY

  const tradeDuration = calculateDuration(form.datetime_entrada, form.datetime_saida)
  const hasEntry = Boolean(form.datetime_entrada)
  const hasExit = Boolean(form.datetime_saida)
  const isDayTrade =
    hasEntry &&
    hasExit &&
    toLocalDateKey(form.datetime_entrada) === toLocalDateKey(form.datetime_saida)

  const timingBadge = (() => {
    if (tradeDuration !== '-') {
      if (isDayTrade) return { text: `${tradeDuration} · Day trade`, tone: 'day' }
      return { text: tradeDuration, tone: 'duration' }
    }
    if (hasEntry && !hasExit) return { text: 'Em aberto', tone: 'open' }
    return { text: '—', tone: 'neutral' }
  })()

  const hasStop = Boolean(form.preco_stop)
  const hasTarget = Boolean(form.preco_alvo)
  const hasEntryPrice = Boolean(form.preco_entrada)

  const riskReward = (() => {
    if (!hasStop || !hasTarget || !hasEntryPrice) return null
    const entry = toSafeNumber(form.preco_entrada)
    const stop = toSafeNumber(form.preco_stop)
    const target = toSafeNumber(form.preco_alvo)
    const risk = Math.abs(entry - stop)
    const reward = Math.abs(target - entry)
    if (risk <= 0) return null
    return `1:${(reward / risk).toFixed(1)}`
  })()

  const riskOneR = (() => {
    if (!hasStop || !hasEntryPrice) return null
    const value = calculateRiskValue(form)
    return value > 0 ? formatCurrency(value) : null
  })()

  const riskMap = (() => {
    if (!hasEntryPrice) return null
    const entry = toSafeNumber(form.preco_entrada)
    const stop = hasStop ? toSafeNumber(form.preco_stop) : null
    const target = hasTarget ? toSafeNumber(form.preco_alvo) : null
    const points = [entry]
    if (stop != null) points.push(stop)
    if (target != null) points.push(target)
    if (points.length < 2) return null

    const min = Math.min(...points)
    const max = Math.max(...points)
    const range = max - min || 1
    const pct = (price) => Math.min(100, Math.max(0, ((price - min) / range) * 100))

    return {
      entry: pct(entry),
      stop: stop != null ? pct(stop) : null,
      target: target != null ? pct(target) : null
    }
  })()

  const riskHint = (() => {
    if (hasStop && hasTarget) return null
    if (!hasStop && !hasTarget) {
      return 'Sem Stop e Alvo, as métricas R-Múltiplo, Expectância, SQN e Eficiência não serão calculadas.'
    }
    if (!hasStop) {
      return 'Sem Stop Loss, as métricas R-Múltiplo, Expectância e SQN não serão calculadas.'
    }
    return 'Sem Take Profit, a Eficiência de Captura não será calculada.'
  })()

  const renderRiskRow = ({ kind, field, label, sublabel, Icon }) => {
    const value = form[field]
    return (
      <div
        className={`risk-row risk-row--${kind} ${!value ? 'is-empty' : ''} ${errorClass(field)}`}
      >
        <div className="risk-row__head">
          <span className={`risk-icon risk-icon--${kind}`} aria-hidden>
            <Icon />
          </span>
          <div className="risk-row__labels">
            <span className="risk-row__label">{label}</span>
            <span className="risk-row__sublabel">{sublabel}</span>
          </div>
        </div>
        <div className="risk-row__field">
          <input
            type="number"
            step="0.01"
            name={field}
            value={value}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="0.00"
            inputMode="decimal"
            aria-label={label}
          />
        </div>
        {renderError(field)}
      </div>
    )
  }

  const targetRow = renderRiskRow({
    kind: 'target',
    field: 'preco_alvo',
    label: 'Take Profit',
    sublabel: 'Alvo planejado (opcional)',
    Icon: TrendingUp
  })

  const stopRow = renderRiskRow({
    kind: 'stop',
    field: 'preco_stop',
    label: 'Stop Loss',
    sublabel: 'Limite de perda (opcional)',
    Icon: TrendingDown
  })

  const entryRef = hasEntryPrice ? (
    <div className="risk-ref" aria-hidden>
      <span className="risk-ref__line" />
      <span className="risk-ref__label">
        Entrada · {toSafeNumber(form.preco_entrada).toFixed(2)}
      </span>
      <span className="risk-ref__line" />
    </div>
  ) : null

  const followedPlan = isSeguiuPlanoSim(form.seguiu_plano)
  const brokePlan = isSeguiuPlanoNao(form.seguiu_plano)
  const emotionalState = EMOTIONAL_STATES.find((state) => state.value === form.estado_emocional)

  const behaviorBadges = (() => {
    const badges = []
    if (followedPlan) badges.push({ text: 'Plano OK', tone: 'ok' })
    if (brokePlan) badges.push({ text: 'Fora do plano', tone: 'off' })
    if (emotionalState) {
      badges.push({
        text: `${emotionalState.emoji} ${emotionalState.value}`,
        tone: 'emotion'
      })
    }
    if (badges.length === 0) badges.push({ text: 'Opcional', tone: 'neutral' })
    return badges
  })()

  return (
    <aside className="modal-left-panel">
      <div className="left-panel-scroll custom-scrollbar">
        {/* 1. Dados da Operação */}
        <div className="panel-section">
          <div className={`op-card ${isLong ? 'op-card--long' : 'op-card--short'}`}>
            <div className={`op-asset-block ${errorClass('ativo')}`}>
              <div className="op-asset">
                <div className="op-asset__head">
                  <span className="op-asset__label">Ativo negociado</span>
                </div>
                <div className="op-asset__field">
                  <input
                    className="op-asset__input"
                    name="ativo"
                    value={form.ativo}
                    onChange={handleChange}
                    onBlur={(e) => {
                      handleAssetBlur(e)
                      onFieldBlur('ativo', e.target.value)
                    }}
                    placeholder="ATIVO"
                    maxLength={10}
                    autoFocus
                    aria-label="Ativo negociado"
                    spellCheck={false}
                    autoComplete="off"
                  />
                </div>
                <p className="op-asset__hint">Ticker do contrato ou ação — ex.: WIN, WDO, PETR4</p>
              </div>
              {renderError('ativo')}
            </div>

            <div className="op-direction" data-atlas-field="tipo_operacao">
              <span className="op-direction__label">Direção da operação</span>
              <div className="op-direction__segment" role="group" aria-label="Direção da operação">
                <button
                  type="button"
                  className={`op-dir-btn toggle-btn compra ${isLong ? 'active' : ''}`}
                  aria-pressed={isLong}
                  onClick={() => setForm((prev) => ({ ...prev, tipo_operacao: OP_BUY }))}
                >
                  <TrendingUp size={15} aria-hidden />
                  Compra
                </button>
                <button
                  type="button"
                  className={`op-dir-btn toggle-btn venda ${!isLong ? 'active' : ''}`}
                  aria-pressed={!isLong}
                  onClick={() => setForm((prev) => ({ ...prev, tipo_operacao: OP_SELL }))}
                >
                  <TrendingDown size={15} aria-hidden />
                  Venda
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Configuração */}
        <div className="panel-section">
          <div className="cfg-card">
            <div className="cfg-band cfg-band--params">
              <span className="cfg-band__label">Parâmetros do ativo</span>
              <div className="cfg-params__grid">
                <div className="cfg-field">
                  <span className="cfg-field__label">Tipo</span>
                  <div className="cfg-field__control">
                    <select name="tipo_ativo" value={form.tipo_ativo} onChange={handleChange}>
                      {ASSET_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="cfg-field">
                  <span className="cfg-field__label">Timeframe</span>
                  <div className="cfg-field__control">
                    <select name="tempo_grafico" value={form.tempo_grafico} onChange={handleChange}>
                      {CHART_TIMEFRAMES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className={`cfg-field cfg-field--tick ${errorClass('valor_tick')}`}>
                  <span className="cfg-field__label">R$ / ponto</span>
                  <div className="cfg-field__control">
                    <input
                      type="number"
                      step="0.01"
                      name="valor_tick"
                      value={form.valor_tick}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="0.20"
                      inputMode="decimal"
                      aria-label="Valor por ponto"
                    />
                  </div>
                  {renderError('valor_tick')}
                </div>
              </div>
            </div>

            <div className="cfg-band">
              <span className="cfg-band__label">Leitura do trade</span>
              <div className="cfg-strategy__stack">
                <div className="cfg-field cfg-field--setup" data-atlas-field="setup">
                  <span className="cfg-field__label">Setup / estratégia</span>
                  <div className="cfg-field__control">
                    <SetupAutocomplete name="setup" value={form.setup} onChange={handleChange} />
                  </div>
                </div>

                <div className="cfg-field" data-atlas-field="contexto_mercado">
                  <span className="cfg-field__label">Contexto de mercado</span>
                  <div className="cfg-field__control">
                    <select
                      name="contexto_mercado"
                      value={form.contexto_mercado || ''}
                      onChange={handleChange}
                    >
                      <option value="">Não informado</option>
                      {MARKET_CONTEXT_OPTIONS.map((mc) => (
                        <option key={mc.value} value={mc.value}>
                          {mc.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Timing */}
        <div className="panel-section">
          <div className="time-flow">
            <div className="time-flow__head">
              <span className="time-flow__head-label">Duração da operação</span>
              <span className={`time-flow__badge time-flow__badge--${timingBadge.tone}`}>
                {timingBadge.text}
              </span>
            </div>

            <div className="time-ladder">
              <div className={`time-row time-row--entry ${errorClass('datetime_entrada')}`}>
                <div className="time-row__head">
                  <span className="time-dot time-dot--entry" aria-hidden />
                  <div className="time-row__labels">
                    <span className="time-row__label">Entrada</span>
                    <span className="time-row__sublabel">Abertura da posição</span>
                  </div>
                </div>
                <div className="time-row__field">
                  <input
                    type="datetime-local"
                    name="datetime_entrada"
                    value={form.datetime_entrada}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-label="Data e hora de entrada"
                  />
                </div>
                {renderError('datetime_entrada')}
              </div>

              <div className={`time-row time-row--exit ${errorClass('datetime_saida')}`}>
                <div className="time-row__head">
                  <span
                    className={`time-dot time-dot--exit ${hasExit ? '' : 'is-dim'}`}
                    aria-hidden
                  />
                  <div className="time-row__labels">
                    <span className="time-row__label">Saída</span>
                    <span className="time-row__sublabel">Opcional — deixe vazio se aberto</span>
                  </div>
                </div>
                <div className="time-row__field">
                  <input
                    type="datetime-local"
                    name="datetime_saida"
                    value={form.datetime_saida}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-label="Data e hora de saída"
                  />
                </div>
                {renderError('datetime_saida')}
              </div>
            </div>
          </div>
        </div>

        {/* 4. Execução */}
        <div className="panel-section">
          <div className="exec-flow">
            <div className={`exec-qty-block ${errorClass('qtd_contratos')}`}>
              <div className="exec-qty">
                <div className="exec-qty__meta">
                  <span className="exec-qty__label">Quantidade</span>
                  <span className="exec-qty__hint">Contratos negociados</span>
                </div>
                <div className="exec-qty__field">
                  <input
                    type="number"
                    className="exec-qty__input"
                    name="qtd_contratos"
                    value={form.qtd_contratos}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="1"
                    min="1"
                    inputMode="numeric"
                    aria-label="Quantidade de contratos"
                  />
                  <span className="exec-qty__unit">ct</span>
                </div>
              </div>
              {renderError('qtd_contratos')}
            </div>

            <div className="exec-prices">
              <div className={`exec-price-row exec-price-row--entry ${errorClass('preco_entrada')}`}>
                <div className="exec-price-row__head">
                  <span className="exec-dot exec-dot--entry" aria-hidden />
                  <div className="exec-price-row__labels">
                    <span className="exec-price-row__label">Preço de entrada</span>
                  </div>
                </div>
                <div className="exec-price-row__field">
                  <input
                    type="number"
                    step="0.01"
                    name="preco_entrada"
                    value={form.preco_entrada}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="0.00"
                    inputMode="decimal"
                    aria-label="Preço de entrada"
                  />
                </div>
                {renderError('preco_entrada')}
              </div>

              <div className={`exec-price-row exec-price-row--exit ${errorClass('preco_saida')}`}>
                <div className="exec-price-row__head">
                  <span
                    className={`exec-dot exec-dot--exit ${form.preco_saida ? '' : 'is-dim'}`}
                    aria-hidden
                  />
                  <div className="exec-price-row__labels">
                    <span className="exec-price-row__label">Preço de saída</span>
                    <span className="exec-price-row__sublabel">Opcional — deixe vazio se aberto</span>
                  </div>
                </div>
                <div className="exec-price-row__field">
                  <input
                    type="number"
                    step="0.01"
                    name="preco_saida"
                    value={form.preco_saida}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="0.00"
                    inputMode="decimal"
                    aria-label="Preço de saída"
                  />
                </div>
                {renderError('preco_saida')}
              </div>
            </div>
          </div>
        </div>

        {/* 5. Risco */}
        <div className="panel-section">
          <div className="risk-flow">
            <div className="risk-flow__head">
              <span className="risk-flow__head-label">Plano de risco</span>
              <div className="risk-flow__badges">
                {riskReward ? (
                  <span className="risk-flow__badge risk-flow__badge--rr">R:R {riskReward}</span>
                ) : null}
                {riskOneR ? (
                  <span className="risk-flow__badge risk-flow__badge--1r">1R · {riskOneR}</span>
                ) : null}
                {!riskReward && !riskOneR ? (
                  <span className="risk-flow__badge risk-flow__badge--warn">Opcional</span>
                ) : null}
              </div>
            </div>

            {riskMap ? (
              <div className="risk-map" aria-hidden>
                <div className="risk-map__track">
                  {riskMap.stop != null ? (
                    <span
                      className="risk-map__pin risk-map__pin--stop"
                      style={{ left: `${riskMap.stop}%` }}
                    />
                  ) : null}
                  <span
                    className="risk-map__pin risk-map__pin--entry"
                    style={{ left: `${riskMap.entry}%` }}
                  />
                  {riskMap.target != null ? (
                    <span
                      className="risk-map__pin risk-map__pin--target"
                      style={{ left: `${riskMap.target}%` }}
                    />
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="risk-levels">
              {isLong ? (
                <>
                  {targetRow}
                  {entryRef}
                  {stopRow}
                </>
              ) : (
                <>
                  {stopRow}
                  {entryRef}
                  {targetRow}
                </>
              )}
            </div>

            {riskHint ? (
              <div className="risk-flow__hint">
                <AlertTriangle aria-hidden />
                <span>{riskHint}</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* 6. Comportamento — plano + emoção */}
        <div className="panel-section">
          <div className="disc-flow">
            <div className="disc-flow__head">
              <span className="disc-flow__head-label">Plano e estado emocional</span>
              <div className="disc-flow__badges">
                {behaviorBadges.map((badge) => (
                  <span
                    key={`${badge.tone}-${badge.text}`}
                    className={`disc-flow__badge disc-flow__badge--${badge.tone}`}
                  >
                    {badge.text}
                  </span>
                ))}
              </div>
            </div>

            <div className="disc-block disc-block--plan" data-atlas-field="seguiu_plano">
              <div className="disc-block__head">
                <span className="disc-block__label">Seguiu o plano?</span>
                <span className="disc-block__hint">Aderência à estratégia definida antes da operação</span>
              </div>
              <div className="disc-plan__segment" role="group" aria-label="Seguiu o plano">
                <button
                  type="button"
                  className={`plan-toggle-btn sim ${followedPlan ? 'active' : ''}`}
                  aria-pressed={followedPlan}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      seguiu_plano: isSeguiuPlanoSim(prev.seguiu_plano) ? null : 1
                    }))
                  }
                >
                  <CheckCircle2 aria-hidden />
                  Sim
                </button>
                <button
                  type="button"
                  className={`plan-toggle-btn nao ${brokePlan ? 'active' : ''}`}
                  aria-pressed={brokePlan}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      seguiu_plano: isSeguiuPlanoNao(prev.seguiu_plano) ? null : 0
                    }))
                  }
                >
                  <XCircle aria-hidden />
                  Não
                </button>
              </div>
            </div>

            <div className="disc-block disc-block--emotion" data-atlas-field="estado_emocional">
              <div className="disc-block__head">
                <span className="disc-block__label">Estado emocional</span>
                <span className="disc-block__hint">Como você se sentiu durante a operação</span>
              </div>
              <EmotionalStateChips
                value={form.estado_emocional}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    estado_emocional: e.target.value || null
                  }))
                }
              />
            </div>

            <p className="disc-flow__foot">
              Esses dados alimentam insights de aderência ao plano e análise comportamental.
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}

TradeFormLeft.propTypes = {
  form: PropTypes.shape({
    ativo: PropTypes.string,
    tipo_operacao: PropTypes.string,
    tipo_ativo: PropTypes.string,
    tempo_grafico: PropTypes.string,
    valor_tick: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    setup: PropTypes.string,
    datetime_entrada: PropTypes.string,
    datetime_saida: PropTypes.string,
    qtd_contratos: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_entrada: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_saida: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    irrf_descontado: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_stop: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_alvo: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    risco_planejado_brl: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    risco_pts_ate_stop: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    seguiu_plano: PropTypes.oneOfType([PropTypes.number, PropTypes.object]),
    estado_emocional: PropTypes.string,
    contexto_mercado: PropTypes.string
  }).isRequired,
  handleChange: PropTypes.func.isRequired,
  handleAssetBlur: PropTypes.func.isRequired,
  setForm: PropTypes.func.isRequired,
  errors: PropTypes.object,
  onFieldBlur: PropTypes.func
}
