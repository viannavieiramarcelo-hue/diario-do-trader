/**
 * Consolidador de "Próximas Ações" para a Página de Performance.
 *
 * Reaproveita os blocos de stats já calculados (directionalStats, statsBySetup,
 * insightsTiming, statsByContextoMercado, averageExcursions, streaks, maxDrawdown,
 * efficiencyIndex) e produz uma lista de ações priorizadas — cada ação tem:
 *
 *   - id: string única
 *   - title: chamada curta e imperativa (ex.: "Pausar lado COMPRA")
 *   - detail: 1 frase com a evidência numérica
 *   - tone: 'danger' | 'warning' | 'neutral' | 'positive'
 *   - priority: número (maior = mais urgente). Mistura severidade + impacto financeiro.
 *   - cta: { label, action } onde `action` é uma string roteável
 *           ('go-diary-direction-long', 'go-diary-setup', 'mark-reviewed', ...).
 *           O componente que consome decide como navegar.
 *
 * Ordenação:
 *  1. Sort decrescente por priority.
 *  2. Deduplica por categoria principal (não 2 ações de "direção" no top 3).
 *  3. Retorna top N (default 3).
 */

import { roundFloat } from './core'

const UNCATEGORIZED_LABEL = 'Não Informado'
const UNCATEGORIZED_THRESHOLD = 0.3

const fmtBRL = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Math.abs(Number(v) || 0)
  )

function pushIfPositive(arr, item) {
  if (item && item.priority > 0) arr.push(item)
}

/**
 * @param {object} stats
 * @param {{ topN?: number }} [opts]
 * @returns {Array<object>}
 */
export function buildNextActions(stats, opts = {}) {
  const topN = opts.topN ?? 3
  if (!stats) return []

  const actions = []

  // ------------------------------------------------------------------------
  // 1. Veredito direcional — lado perdedor recorrente
  // ------------------------------------------------------------------------
  const dir = stats.directionalStats
  if (dir?.long && dir?.short) {
    const longCount = dir.long.count || dir.long.totalTrades || 0
    const shortCount = dir.short.count || dir.short.totalTrades || 0
    const longBad = longCount >= 8 && dir.long.result < 0
    const shortBad = shortCount >= 8 && dir.short.result < 0
    const longGood = longCount >= 8 && dir.long.result > 0
    const shortGood = shortCount >= 8 && dir.short.result > 0

    if (longBad && shortGood) {
      pushIfPositive(actions, {
        id: 'direction-long-weak',
        category: 'direction',
        title: 'Pausar (ou reduzir) o lado COMPRA',
        detail: `Compras: −${fmtBRL(dir.long.result)} em ${longCount} trades. Vendas: +${fmtBRL(dir.short.result)} em ${shortCount}. Seu edge está no SHORT.`,
        tone: 'danger',
        priority: Math.abs(dir.long.result) + 50,
        cta: { label: 'Ver compras no diário', action: 'go-diary-direction-long' }
      })
    } else if (shortBad && longGood) {
      pushIfPositive(actions, {
        id: 'direction-short-weak',
        category: 'direction',
        title: 'Pausar (ou reduzir) o lado VENDA',
        detail: `Vendas: −${fmtBRL(dir.short.result)} em ${shortCount} trades. Compras: +${fmtBRL(dir.long.result)} em ${longCount}. Seu edge está no LONG.`,
        tone: 'danger',
        priority: Math.abs(dir.short.result) + 50,
        cta: { label: 'Ver vendas no diário', action: 'go-diary-direction-short' }
      })
    }
  }

  // ------------------------------------------------------------------------
  // 2. Setup com expectativa negativa e amostra mínima
  // ------------------------------------------------------------------------
  if (Array.isArray(stats.statsBySetup)) {
    const negSetup = stats.statsBySetup
      .filter((s) => s && s.totalTrades >= 10)
      .map((s) => ({
        ...s,
        // Tenta usar expectativa em R; se não existir, usa winRate − 50 normalizado
        edge: typeof s.expectancy === 'number' ? s.expectancy : (s.winRate || 50) / 100 - 0.5
      }))
      .filter((s) => s.edge < -0.15 && typeof s.result === 'number' && s.result < 0)
      .sort((a, b) => a.result - b.result)[0]

    if (negSetup) {
      const loss = Math.abs(negSetup.result)
      const setupName = negSetup.setup || negSetup.name || 'Setup'
      pushIfPositive(actions, {
        id: `setup-neg-${setupName}`.replace(/\s+/g, '-'),
        category: 'setup',
        title: `Revisar regras do setup «${setupName}»`,
        detail: `Expectativa ${roundFloat(negSetup.edge, 2)}R em ${negSetup.totalTrades} trades · prejuízo acumulado ${fmtBRL(loss)}. Revise critério de entrada ou suspenda até o edge se estabilizar.`,
        tone: 'danger',
        priority: loss + 30,
        cta: { label: 'Filtrar no diário', action: `go-diary-setup:${setupName}` }
      })
    }
  }

  // ------------------------------------------------------------------------
  // 3. Trades sem categoria > 30%
  // ------------------------------------------------------------------------
  const totalTrades = stats.totalTrades || 0
  if (totalTrades > 0) {
    const groupsToCheck = [
      { data: stats.statsByContextoMercado, label: 'contexto de mercado' },
      { data: stats.statsByEstadoEmocional, label: 'estado emocional' },
      { data: stats.statsByNotaExecucao, label: 'nota de execução' }
    ]
    const offenders = []
    for (const g of groupsToCheck) {
      if (!Array.isArray(g.data)) continue
      const uncat = g.data.find((r) => r?.name === UNCATEGORIZED_LABEL)
      if (uncat && uncat.totalTrades / totalTrades > UNCATEGORIZED_THRESHOLD) {
        offenders.push(`${uncat.totalTrades} sem ${g.label}`)
      }
    }
    if (offenders.length > 0) {
      pushIfPositive(actions, {
        id: 'categorize-trades',
        category: 'tagging',
        title: 'Completar categorias nos trades recentes',
        detail: `${offenders.join(' · ')}. Preencha contexto, emoção e nota ao fechar o próximo trade para destravar insights na Performance.`,
        tone: 'warning',
        priority: 40 + offenders.length * 10,
        cta: { label: 'Revisar no Diário', action: 'go-diary-uncategorized' }
      })
    }
  }

  // ------------------------------------------------------------------------
  // 4. Eficiência baixa (<30%) — saídas precoces
  // ------------------------------------------------------------------------
  const eff = Number(stats.efficiencyIndex?.value)
  const avgMfe = Number(stats.averageExcursions?.avgMfe) || 0
  const mfeCount = Number(stats.averageExcursions?.mfeCount) || 0
  if (Number.isFinite(eff) && eff > 0 && eff < 30 && mfeCount >= 10) {
    pushIfPositive(actions, {
      id: 'efficiency-low',
      category: 'execution',
      title: 'Trabalhar saídas — você captura só ' + eff + '% do MFE',
      detail: `MFE médio ${fmtBRL(avgMfe)} em ${mfeCount} trades, mas você sai antes. Avalie usar parciais ou trail mais largo nos setups vencedores.`,
      tone: 'warning',
      priority: 30 + (30 - eff)
    })
  }

  // ------------------------------------------------------------------------
  // 5. Streak de perdas no limite estatístico
  // ------------------------------------------------------------------------
  const streaks = stats.streaks
  if (streaks?.currentStreak?.type === 'loss') {
    const curLoss = streaks.currentStreak.length
    const expectedMax = Number(streaks.expectedMaxLossStreak) || 0
    if (expectedMax > 0 && curLoss >= expectedMax) {
      pushIfPositive(actions, {
        id: 'loss-streak-limit',
        category: 'risk',
        title: 'Reduzir tamanho — sequência de perdas no limite',
        detail: `${curLoss} perdas consecutivas vs limite estatístico ${expectedMax}. Considere operar com 50% do tamanho até quebrar a sequência.`,
        tone: 'danger',
        priority: 70 + curLoss * 5
      })
    }
  }

  // ------------------------------------------------------------------------
  // 6. DD em curso por muitos dias
  // ------------------------------------------------------------------------
  const dd = stats.maxDrawdown
  const daysInDd = dd?.daysInCurrentDrawdown ?? dd?.daysSinceValley ?? 0
  if (dd?.inDrawdown && daysInDd >= 7 && dd.currentDrawdown > 0) {
    pushIfPositive(actions, {
      id: 'dd-long-running',
      category: 'risk',
      title: 'Pausar para revisão de processo — drawdown longo',
      detail: `Drawdown atual ${fmtBRL(dd.currentDrawdown)} (${dd.currentDrawdownPct}%) sem recuperação há ${daysInDd} dias (desde o fundo após o último pico). Releia regras antes de buscar volume.`,
      tone: 'danger',
      priority: Math.abs(dd.currentDrawdown) + daysInDd * 5
    })
  }

  // ------------------------------------------------------------------------
  // 7. Insight de timing severo (1 max) — copia do que já existe
  // ------------------------------------------------------------------------
  const tInsight = Array.isArray(stats.insightsTiming)
    ? stats.insightsTiming.find((i) => i.severity === 'high')
    : null
  if (tInsight) {
    pushIfPositive(actions, {
      id: `timing-${tInsight.id}`,
      category: 'timing',
      title: 'Evitar janela de execução fraca',
      detail: tInsight.text,
      tone: tInsight.severity === 'high' ? 'danger' : 'warning',
      priority: tInsight.severity === 'high' ? 55 : 35
    })
  }

  // ------------------------------------------------------------------------
  // 8. Setup positivo subutilizado (alto edge, baixa amostra) — escalar
  // ------------------------------------------------------------------------
  if (Array.isArray(stats.statsBySetup)) {
    const goodSetup = stats.statsBySetup
      .filter((s) => s && typeof s.expectancy === 'number')
      .filter((s) => s.totalTrades >= 6 && s.totalTrades < 20 && s.expectancy > 0.3)
      .sort((a, b) => b.expectancy - a.expectancy)[0]

    if (goodSetup) {
      pushIfPositive(actions, {
        id: `setup-scale-${goodSetup.name}`.replace(/\s+/g, '-'),
        category: 'opportunity',
        title: `Escalar foco no setup «${goodSetup.name}»`,
        detail: `Expectativa +${roundFloat(goodSetup.expectancy, 2)}R em ${goodSetup.totalTrades} trades — alta amostragem fina, considere alocar mais sinais aqui.`,
        tone: 'positive',
        priority: 20 + goodSetup.expectancy * 30
      })
    }
  }

  // Ordena por prioridade (decrescente) e deduplica por categoria
  actions.sort((a, b) => b.priority - a.priority)

  const seenCategories = new Set()
  const deduped = []
  for (const a of actions) {
    if (!seenCategories.has(a.category)) {
      seenCategories.add(a.category)
      deduped.push(a)
    }
    if (deduped.length >= topN) break
  }

  return deduped
}
