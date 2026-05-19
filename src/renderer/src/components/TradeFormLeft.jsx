import PropTypes from 'prop-types'
import * as Icons from './Icons'
import TradeRiskPanel from './TradeRiskPanel'
import TradeResultKpiPanel from './TradeResultKpiPanel'
import SetupAutocomplete from './SetupAutocomplete'
import EmotionalStateChips from './EmotionalStateChips'

import { ASSET_TYPES, CHART_TIMEFRAMES, MARKET_CONTEXT_OPTIONS, OP_BUY, OP_SELL } from '../utils'

const NOOP = () => {}

// Âncoras de qualidade da execução: dão sentido consistente às 5 estrelas
const EXECUTION_QUALITY_ANCHORS = {
  1: 'Fugi do plano',
  2: 'Hesitei e improvisei',
  3: 'Cumpri o essencial',
  4: 'Cumpri com clareza',
  5: 'Disciplina cirúrgica'
}

export default function TradeFormLeft({
  form,
  handleChange,
  handleAssetBlur,
  setForm,
  accountCapital = 0,
  dailyRiskLimitPct = 0,
  otherDayRiskBrl = 0,
  riskDayKey = '',
  riskDayLabel = '',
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

  const isCompra = form.tipo_operacao === OP_BUY
  const mfeFieldTitle = isCompra
    ? 'Maior preço atingido durante o trade. Use o mesmo formato do preço de entrada (ex.: 200500).'
    : 'Menor preço atingido durante o trade. Use o mesmo formato do preço de entrada.'
  const maeFieldTitle = isCompra
    ? 'Menor preço atingido durante o trade. Use o mesmo formato do preço de entrada (ex.: 200130).'
    : 'Maior preço atingido durante o trade. Use o mesmo formato do preço de entrada.'

  return (
    <aside className="modal-left-panel">
      <div className="left-panel-scroll custom-scrollbar">
        {/* 1. Header & Ativo */}
        <div>
          <div className="section-header section-header-mb-12">
            <Icons.Activity /> Dados da Operação
          </div>

          <div className={`input-hero-wrapper ${errorClass('ativo')}`}>
            <input
              className="input-hero"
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
            />
          </div>
          {renderError('ativo')}

          <div className="direction-toggles" data-atlas-field="tipo_operacao">
            <button
              type="button"
              className={`toggle-btn compra ${form.tipo_operacao === OP_BUY ? 'active' : ''}`}
              onClick={() => setForm((prev) => ({ ...prev, tipo_operacao: OP_BUY }))}
            >
              <Icons.TrendingUp /> Compra
            </button>
            <button
              type="button"
              className={`toggle-btn venda ${form.tipo_operacao === OP_SELL ? 'active' : ''}`}
              onClick={() => setForm((prev) => ({ ...prev, tipo_operacao: OP_SELL }))}
            >
              <Icons.TrendingDown /> Venda
            </button>
          </div>
        </div>

        {/* 2. Configuração */}
        <div className="panel-section">
          <div className="section-header">
            <Icons.Layers /> Configuração
          </div>
          <div className="grid-3">
            <div className="input-box">
              <label>Tipo</label>
              <select name="tipo_ativo" value={form.tipo_ativo} onChange={handleChange}>
                {ASSET_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="input-box">
              <label>Timeframe</label>
              <select name="tempo_grafico" value={form.tempo_grafico} onChange={handleChange}>
                {CHART_TIMEFRAMES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className={`input-box ${errorClass('valor_tick')}`}>
              <label>Valor/Ponto</label>
              <input
                type="number"
                step="0.01"
                name="valor_tick"
                value={form.valor_tick}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="0.20"
              />
              {renderError('valor_tick')}
            </div>
          </div>
          <div className="grid-2">
            <div className="input-box" data-atlas-field="setup">
              <label>Setup / Estratégia</label>
              <SetupAutocomplete name="setup" value={form.setup} onChange={handleChange} />
            </div>
            <div className="input-box" data-atlas-field="contexto_mercado">
              <label>Contexto de Mercado</label>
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

        {/* 3. Timing */}
        <div className="panel-section">
          <div className="section-header">
            <Icons.Clock /> Timing
          </div>
          <div className={`input-box ${errorClass('datetime_entrada')}`}>
            <label>Entrada (Data/Hora)</label>
            <input
              type="datetime-local"
              name="datetime_entrada"
              value={form.datetime_entrada}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            {renderError('datetime_entrada')}
          </div>
          <div className={`input-box ${errorClass('datetime_saida')}`}>
            <label>
              Saída (Data/Hora) <span className="label-optional">(opcional)</span>
            </label>
            <input
              type="datetime-local"
              name="datetime_saida"
              value={form.datetime_saida}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            {renderError('datetime_saida')}
          </div>
        </div>

        {/* 4. Execução */}
        <div className="panel-section">
          <div className="section-header">
            <Icons.DollarSign /> Execução & Financeiro
          </div>
          <div className="grid-2" style={{ marginBottom: '4px' }}>
            <div className={`input-box ${errorClass('qtd_contratos')}`}>
              <label>Quantidade</label>
              <input
                type="number"
                name="qtd_contratos"
                value={form.qtd_contratos}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="1"
              />
              {renderError('qtd_contratos')}
            </div>
          </div>
          <div className="grid-2">
            <div className={`input-box ${errorClass('preco_entrada')}`}>
              <label>Pr. Entrada</label>
              <input
                type="number"
                step="0.01"
                name="preco_entrada"
                value={form.preco_entrada}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="0.00"
              />
              {renderError('preco_entrada')}
            </div>
            <div className={`input-box ${errorClass('preco_saida')}`}>
              <label>
                Pr. Saída <span className="label-optional">(opcional)</span>
              </label>
              <input
                type="number"
                step="0.01"
                name="preco_saida"
                value={form.preco_saida}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="0.00"
              />
              {renderError('preco_saida')}
            </div>
          </div>
          <div className="grid-2">
            <div className={`input-box ${errorClass('custo_operacional')}`}>
              <label>Custos (R$)</label>
              <input
                type="number"
                step="0.01"
                name="custo_operacional"
                value={form.custo_operacional}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="0.00"
              />
              {renderError('custo_operacional')}
            </div>
            <div className={`input-box ${errorClass('irrf_descontado')}`}>
              <label>
                IRRF (R$) <span className="label-optional">(auto)</span>
              </label>
              <input
                type="number"
                step="0.01"
                name="irrf_descontado"
                value={form.irrf_descontado}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="0.00"
                title="Calculado automaticamente como 1% × max(0, bruto − custo) para Day Trade. Você pode sobrescrever manualmente."
              />
              {renderError('irrf_descontado')}
            </div>
          </div>

          {/* Painel KPI em tempo real — aparece logo após preços */}
          <TradeResultKpiPanel form={form} accountCapital={accountCapital} />
        </div>

        {/* 5. Risco */}
        <div
          className="panel-section"
          style={{ borderTop: '1px solid var(--cor-borda)', paddingTop: '16px' }}
        >
          <div className="section-header">
            <Icons.AlertTriangle /> Risco
          </div>
          <div className="grid-2">
            <div
              className={`input-box ${!form.preco_stop ? 'risk-empty' : ''} ${errorClass('preco_stop')}`}
            >
              <label>
                Stop Loss <span className="label-optional">(opcional)</span>
              </label>
              <input
                type="number"
                step="0.01"
                name="preco_stop"
                value={form.preco_stop}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="0.00"
              />
              {renderError('preco_stop')}
            </div>
            <div
              className={`input-box ${!form.preco_alvo ? 'risk-empty' : ''} ${errorClass('preco_alvo')}`}
            >
              <label>
                Take Profit <span className="label-optional">(opcional)</span>
              </label>
              <input
                type="number"
                step="0.01"
                name="preco_alvo"
                value={form.preco_alvo}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="0.00"
              />
              {renderError('preco_alvo')}
            </div>
          </div>
          {(!form.preco_stop || !form.preco_alvo) && (
            <div className="risk-warning-hint" style={{ marginTop: '12px' }}>
              <Icons.AlertTriangle />
              <span>
                {!form.preco_stop && !form.preco_alvo
                  ? 'Sem Stop e Alvo, as métricas R-Múltiplo, Expectância, SQN e Eficiência não serão calculadas.'
                  : !form.preco_stop
                    ? 'Sem Stop Loss, as métricas R-Múltiplo, Expectância e SQN não serão calculadas.'
                    : 'Sem Take Profit, a Eficiência de Captura não será calculada.'}
              </span>
            </div>
          )}
          <TradeRiskPanel
            form={form}
            accountCapital={accountCapital}
            dailyRiskLimitPct={dailyRiskLimitPct}
            otherDayRiskBrl={otherDayRiskBrl}
            riskDayKey={riskDayKey}
            riskDayLabel={riskDayLabel}
          />
          <div className="grid-2" style={{ marginTop: '12px' }}>
            <div className="input-box">
              <label>
                MFE — máx. a favor{' '}
                <span className="label-optional">(opcional, preço do ativo)</span>
              </label>
              <input
                type="number"
                step="0.01"
                name="mfe"
                value={form.mfe}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={form.preco_entrada ? String(form.preco_entrada) : 'Ex.: 200500'}
                title={mfeFieldTitle}
              />
            </div>
            <div className="input-box">
              <label>
                MAE — máx. contra{' '}
                <span className="label-optional">(opcional, preço do ativo)</span>
              </label>
              <input
                type="number"
                step="0.01"
                name="mae"
                value={form.mae}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={form.preco_entrada ? String(form.preco_entrada) : 'Ex.: 200130'}
                title={maeFieldTitle}
              />
            </div>
          </div>
          <p
            className="excursion-price-hint"
            style={{
              marginTop: '8px',
              fontSize: '12px',
              lineHeight: 1.45,
              color: 'var(--cor-texto-secundario, #8b949e)'
            }}
          >
            {isCompra
              ? 'Compra: MFE = maior preço no trade; MAE = menor preço. Não use só a distância em pontos — informe o preço como na entrada.'
              : 'Venda: MFE = menor preço no trade; MAE = maior preço. Não use só a distância em pontos — informe o preço como na entrada.'}
          </p>
        </div>

        {/* 6. Disciplina & Estado Emocional */}
        <div className="panel-section">
          <div className="section-header">
            <Icons.CheckCircle /> Disciplina
          </div>
          <div className="plan-toggle-row" data-atlas-field="seguiu_plano">
            <span className="plan-toggle-label">Seguiu o plano?</span>
            <div className="plan-toggle-buttons">
              <button
                type="button"
                className={`plan-toggle-btn sim ${form.seguiu_plano === 1 ? 'active' : ''}`}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    seguiu_plano: prev.seguiu_plano === 1 ? null : 1
                  }))
                }
              >
                Sim
              </button>
              <button
                type="button"
                className={`plan-toggle-btn nao ${form.seguiu_plano === 0 ? 'active' : ''}`}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    seguiu_plano: prev.seguiu_plano === 0 ? null : 0
                  }))
                }
              >
                Não
              </button>
            </div>
          </div>
          <div className="discipline-block" data-atlas-field="estado_emocional">
            <label className="discipline-block__label">Estado Emocional</label>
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
          <div className="discipline-block" data-atlas-field="nota_execucao">
            <label className="discipline-block__label">Qualidade da Execução</label>
            <div className="star-rating-container">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`star-btn ${form.nota_execucao >= star ? 'active' : ''}`}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      nota_execucao: prev.nota_execucao === star ? null : star
                    }))
                  }
                  title={`${star} ★ — ${EXECUTION_QUALITY_ANCHORS[star]}`}
                  aria-label={`${star} estrela${star > 1 ? 's' : ''}: ${EXECUTION_QUALITY_ANCHORS[star]}`}
                >
                  <Icons.Star />
                </button>
              ))}
            </div>
            <div className="star-rating-hint">
              {form.nota_execucao
                ? `${form.nota_execucao}/5 — ${EXECUTION_QUALITY_ANCHORS[form.nota_execucao]}`
                : 'Passe o mouse para ver o significado de cada nível'}
            </div>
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
    custo_operacional: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    irrf_descontado: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_stop: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    preco_alvo: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    mfe: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    mae: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    risco_planejado_brl: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    risco_pts_ate_stop: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    seguiu_plano: PropTypes.oneOfType([PropTypes.number, PropTypes.object]),
    estado_emocional: PropTypes.string,
    nota_execucao: PropTypes.oneOfType([PropTypes.number, PropTypes.object]),
    contexto_mercado: PropTypes.string
  }).isRequired,
  handleChange: PropTypes.func.isRequired,
  handleAssetBlur: PropTypes.func.isRequired,
  setForm: PropTypes.func.isRequired,
  accountCapital: PropTypes.number,
  dailyRiskLimitPct: PropTypes.number,
  otherDayRiskBrl: PropTypes.number,
  riskDayKey: PropTypes.string,
  riskDayLabel: PropTypes.string,
  errors: PropTypes.object,
  onFieldBlur: PropTypes.func
}
