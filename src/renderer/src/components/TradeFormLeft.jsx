import PropTypes from 'prop-types'
import * as Icons from './Icons'

import { ASSET_TYPES, OP_BUY, OP_SELL } from '../utils'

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
              <input
                name="tempo_grafico"
                value={form.tempo_grafico}
                onChange={handleChange}
                placeholder="5m"
                maxLength={8}
              />
            </div>
            <div className="input-box">
              <label>Valor por Ponto</label>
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
            <div className="input-box border-red">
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
            <div className="input-box border-green">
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
    preco_alvo: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  }).isRequired,
  handleChange: PropTypes.func.isRequired,
  handleAssetBlur: PropTypes.func.isRequired,
  setForm: PropTypes.func.isRequired
}
