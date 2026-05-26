/**
 * Microcopy curta (máx. ~2 linhas) para métricas da página Performance.
 * Usar com matrixTooltip() quando houver dica condicional.
 */

export function matrixTooltip(definition, hint) {
  return hint ? `${definition}\n${hint}` : definition
}

export const MATRIX_TOOLTIPS = {
  profitFactor:
    'Total ganhos ÷ total perdas (líquido). Abaixo de 1,0 o sistema perde dinheiro.',
  expectancy:
    'Expectativa em R menos custo médio em R (taxas). Edge real por trade arriscado.',
  breakeven: 'Quantos R de “pedágio” custos consomem antes de lucrar, em média.',
  calmar: 'Retorno anualizado estimado ÷ maior drawdown em R$. Mede retorno por estresse.',
  planAdherence: '% de trades em que você marcou “seguiu o plano”.',
  stopDiscipline:
    'Respeito ao stop: % de perdas dentro do planejado (tolerância ~10% de slippage).',
  sqn: '√N × (média R ÷ desvio). Quanto maior, mais consistente o sistema.',
  reflection:
    'Texto em perdas ÷ texto em ganhos. Abaixo de 1 = menos reflexão nas perdas.',
  efficiency:
    '% do MFE financeiro capturado como lucro bruto. Baixa = saída precoce (“alface”).',
  riskOfRuin:
    'Chance simplificada de perder ~50% da conta em 20 unidades de risco.'
}

export const KPI_TOOLTIPS = {
  netResult: 'Soma do P&L após custos e IRRF no recorte filtrado.',
  winRate:
    '% de trades fechados com lucro líquido (breakeven não entra na conta).',
  payoff:
    'Ganho médio ÷ perda média em R$. Acima de 1,0 o ganho cobre a perda.',
  maxDrawdown: 'Maior queda do pico ao fundo no período, em R$ e % do pico.',
  maxDrawdownRecoveryInProgress:
    'Ainda abaixo do último pico.\nD+N: há quantos dias estou neste drawdown em relação ao último pico.',
  maxDrawdownRecoveryDuration:
    'Dias entre o vale do maior drawdown e o retorno ao pico daquele tombo.',
  maxDrawdownRecoveryRecovered: 'Saldo voltou ao pico do maior drawdown histórico.',
  maxDrawdownRecoveryNone: 'Nenhuma queda do pico ao fundo no recorte filtrado.',
  comparePeriod: 'Comparação com o período do mesmo tamanho imediatamente anterior.'
}

export const INSTITUTIONAL_TOOLTIPS = {
  sharpe:
    'Média R ÷ desvio amostral por trade. Não anualizado — compare o mesmo recorte.\nFaixas: <0,20 ruim · ≥1,00 excelente.',
  sqn:
    '√N × (média R ÷ desvio populacional). Difere do Sharpe (usa amostral).\nConfirme com N alto antes de escalar.',
  meanR: 'Média dos R-múltiplos válidos no recorte (fechados com stop).',
  stdR: 'Desvio amostral dos R — ruído do sistema em unidades de risco.',
  nValid: 'Trades com R válido neste recorte.',
  window: 'Mesmo filtro de datas da página (data de entrada do trade).'
}

export const INSIGHT_STRIP_TOOLTIPS = {
  behavioral: (limit) =>
    `Segmentos com N≥8 e expectativa ≥0,12R abaixo da média do recorte. Até ${limit} destaques — não implica causalidade.`,
  timing: (limit) =>
    `Horário ou dia com N≥6 e expectativa ≥0,12R abaixo da média. Dia é agregado — detalhe no heatmap. Até ${limit} destaques.`
}

export const EXECUTION_TOOLTIPS = {
  mfe: (n) => `Maior excursão a favor do trade (média). N = ${n}.`,
  mae: (n) => `Maior excursão contra o trade (média). N = ${n}.`,
  ratio:
    'MFE ÷ MAE em R$. Acima de 1,5 sugere follow-through saudável; abaixo de 1,2, stop apertado.',
  efficiency: '% do MFE capturado como resultado. Saídas antecipadas reduzem o índice.'
}

export const DIRECTIONAL_TOOLTIPS = {
  payoff:
    'Ganho médio ÷ perda média no lado (R$). Acima de 1,0 o ganho cobre a perda média.'
}
