import PropTypes from 'prop-types'
import * as Icons from './Icons'

import { ASSET_TYPES, CHART_TIMEFRAMES, EMOTIONAL_STATES, MARKET_CONTEXT_OPTIONS, OP_BUY, OP_SELL } from '../utils'

export default function TradeFormLeft({ form, handleChange, handleAssetBlur, setForm }) {
  return (
    <aside className="modal-left-panel">
      <div className="left-panel-scroll custom-scrollbar">
        {/* 1. Header & Ativo */}
        <div>
          <div className="section-header section-header-mb-12">
            <Icons.Activity /> Dados da Operação
          </div>

          <div className="input-hero-wrapper">
            <input
              className="input-hero"
              name="ativo"
              value={form.ativo}
              onChange={handleChange}
              onBlur={handleAssetBlur}
              placeholder="ATIVO"
              maxLength={10}
              autoFocus
            />
          </div>

          <div className="direction-toggles">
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
            <div className="input-box">
              <label>Valor/Ponto</label>
              <input
                type="number"
                step="0.01"
                name="valor_tick"
                value={form.valor_tick}
                onChange={handleChange}
                placeholder="0.20"
              />
            </div>
          </div>
          <div className="grid-2">
            <div className="input-box border-blue">
              <label>Setup / Estratégia</label>
              <input
                name="setup"
                value={form.setup}
                onChange={handleChange}
                placeholder="Ex: Pullback na Média"
                maxLength={80}
              />
            </div>
            <div className="input-box">
              <label>Contexto de Mercado</label>
              <select name="contexto_mercado" value={form.contexto_mercado || ''} onChange={handleChange}>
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
          <div className="input-box border-blue">
            <label style={{ color: 'var(--cor-primaria)' }}>Entrada (Data/Hora)</label>
            <input
              type="datetime-local"
              name="datetime_entrada"
              value={form.datetime_entrada}
              onChange={handleChange}
            />
          </div>
          <div className="input-box">
            <label>Saída (Data/Hora)</label>
            <input
              type="datetime-local"
              name="datetime_saida"
              value={form.datetime_saida}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* 4. Execução */}
        <div className="panel-section">
          <div className="section-header">
            <Icons.DollarSign /> Execução & Financeiro
          </div>
          <div className="grid-2" style={{ marginBottom: '4px' }}>
            <div className="input-box">
              <label>Quantidade</label>
              <input
                type="number"
                name="qtd_contratos"
                value={form.qtd_contratos}
                onChange={handleChange}
                placeholder="1"
              />
            </div>
          </div>
          <div className="grid-2">
            <div className="input-box border-blue">
              <label>Pr. Entrada</label>
              <input
                type="number"
                step="0.01"
                name="preco_entrada"
                value={form.preco_entrada}
                onChange={handleChange}
                placeholder="0.00"
              />
            </div>
            <div className="input-box">
              <label>Pr. Saída</label>
              <input
                type="number"
                step="0.01"
                name="preco_saida"
                value={form.preco_saida}
                onChange={handleChange}
                placeholder="0.00"
              />
            </div>
          </div>
          <div className="grid-2">
            <div className="input-box">
              <label>Custos</label>
              <input
                type="number"
                step="0.01"
                name="custo_operacional"
                value={form.custo_operacional}
                onChange={handleChange}
                placeholder="0.00"
              />
            </div>
            <div className="input-box">
              <label>IRRF</label>
              <input
                type="number"
                step="0.01"
                name="irrf_descontado"
                value={form.irrf_descontado}
                onChange={handleChange}
                placeholder="0.00"
              />
            </div>
          </div>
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
            <div className={`input-box border-red ${!form.preco_stop ? 'risk-empty' : ''}`}>
              <label style={{ color: 'var(--cor-danger)' }}>Stop Loss</label>
              <input
                type="number"
                step="0.01"
                name="preco_stop"
                value={form.preco_stop}
                onChange={handleChange}
                placeholder="0.00"
              />
            </div>
            <div className={`input-box border-green ${!form.preco_alvo ? 'risk-empty' : ''}`}>
              <label style={{ color: 'var(--cor-success)' }}>Take Profit</label>
              <input
                type="number"
                step="0.01"
                name="preco_alvo"
                value={form.preco_alvo}
                onChange={handleChange}
                placeholder="0.00"
              />
            </div>
          </div>
          {(!form.preco_stop || !form.preco_alvo) && (
            <div className="risk-warning-hint">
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
        </div>

        {/* 6. Disciplina & Estado Emocional */}
        <div className="panel-section">
          <div className="section-header">
            <Icons.CheckCircle /> Disciplina
          </div>
          <div className="plan-toggle-row">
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
          <div className="input-box" style={{ marginTop: '8px' }}>
            <label>Estado Emocional</label>
            <select
              name="estado_emocional"
              value={form.estado_emocional || ''}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  estado_emocional: e.target.value || null
                }))
              }
            >
              <option value="">Não informado</option>
              {EMOTIONAL_STATES.map((es) => (
                <option key={es.value} value={es.value}>
                  {es.label}
                </option>
              ))}
            </select>
          </div>
          <div className="input-box" style={{ marginTop: '8px' }}>
            <label>Qualidade da Execução</label>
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
                  title={`${star} Estrela${star > 1 ? 's' : ''}`}
                >
                  <Icons.Star />
                </button>
              ))}
              <span className="star-rating-text">
                {form.nota_execucao ? `${form.nota_execucao} / 5` : 'Não avaliado'}
              </span>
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
    seguiu_plano: PropTypes.oneOfType([PropTypes.number, PropTypes.object]),
    estado_emocional: PropTypes.string,
    nota_execucao: PropTypes.oneOfType([PropTypes.number, PropTypes.object]),
    contexto_mercado: PropTypes.string
  }).isRequired,
  handleChange: PropTypes.func.isRequired,
  handleAssetBlur: PropTypes.func.isRequired,
  setForm: PropTypes.func.isRequired
}
