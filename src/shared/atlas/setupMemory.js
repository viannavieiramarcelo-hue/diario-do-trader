import {
  MAX_ALIASES_PER_SETUP,
  MAX_VOCAB_ENTRIES
} from './constants.js'

function formatVocabularyForPrompt(vocabulary, setupsFromHistory) {
  const lines = []

  if (vocabulary.length > 0) {
    lines.push('Vocabulário ATLAS (nome canônico → como o trader já descreveu antes):')
    for (const entry of vocabulary) {
      const aliases =
        entry.aliases?.length > 0 ? ` | variações: ${entry.aliases.join('; ')}` : ''
      const modelo = entry.modelo_al_brooks ? ` [Brooks: ${entry.modelo_al_brooks}]` : ''
      lines.push(`- "${entry.canonical}"${modelo}${aliases}`)
    }
  }

  const historyOnly = setupsFromHistory.filter(
    (setup) => !vocabulary.some((entry) => entry.canonical.toLowerCase() === setup.toLowerCase())
  )
  if (historyOnly.length > 0) {
    lines.push('Setups já usados no diário (reutilize o nome exato quando couber):')
    lines.push(historyOnly.map((setup) => `- "${setup}"`).join('\n'))
  }

  return lines.length > 0
    ? lines.join('\n')
    : '(Nenhum setup registrado ainda — crie nomes curtos e consistentes, estilo Brooks.)'
}

/**
 * @param {{ setupsFromHistory: string[], vocabulary: Array }} setupContext
 */
export function buildSetupStandardizationBlock(setupContext) {
  const { vocabulary, setupsFromHistory } = setupContext
  const vocabBlock = formatVocabularyForPrompt(vocabulary, setupsFromHistory)

  return `
PADRONIZAÇÃO DE SETUP (obrigatório):
- Infira o setup a partir da narrativa, mesmo que o trader use palavras diferentes ("segunda perna de alta na média" = possivelmente H2 Compra).
- Escolha SEMPRE um nome canônico curto e reutilizável. Prefira um nome já listado abaixo em vez de inventar sinônimo novo.
- "setup": nome canônico final (ex.: "H2 Compra", "MTR Venda", "FBO Compra").
- "setup_termos_narrativa": trecho ou expressão da narrativa que descreveu o gatilho (como o trader falou), para memória futura.
- "modelo_al_brooks": classificação Brooks alinhada ao setup escolhido.

${vocabBlock}`
}

/**
 * @param {Array} trades
 */
export function buildDailyContextBlock(trades) {
  if (!trades || trades.length === 0) return ''

  const lines = [
    '--- CONTEXTO DO DIA (trades já registrados hoje — use para entender referências como "após o último trade", "mercado continuou", etc.) ---'
  ]

  trades.forEach((trade, index) => {
    lines.push(`\nTrade ${index + 1} do dia:`)
    if (trade.setup) lines.push(`  Setup: ${trade.setup}`)
    if (trade.tipo_operacao) lines.push(`  Direção: ${trade.tipo_operacao}`)
    if (trade.contexto_mercado) lines.push(`  Contexto de mercado: ${trade.contexto_mercado}`)
    if (trade.modelo_al_brooks) lines.push(`  Modelo Brooks: ${trade.modelo_al_brooks}`)
    if (trade.seguiu_plano !== null && trade.seguiu_plano !== undefined) {
      lines.push(`  Seguiu o plano: ${trade.seguiu_plano ? 'Sim' : 'Não'}`)
    }
    if (trade.nota_execucao) lines.push(`  Nota execução: ${trade.nota_execucao}/5`)
    if (trade.estado_emocional) lines.push(`  Estado emocional: ${trade.estado_emocional}`)
    if (trade.contexto) lines.push(`  Contexto/Gatilho: ${trade.contexto.slice(0, 350)}`)
    if (trade.execucao) lines.push(`  Execução: ${trade.execucao.slice(0, 250)}`)
    if (trade.aprendizado) lines.push(`  Lição: ${trade.aprendizado.slice(0, 200)}`)
  })

  lines.push('\n--- FIM DO CONTEXTO DO DIA ---')
  return lines.join('\n')
}

/**
 * Atualiza vocabulário de setups em memória (sem I/O).
 *
 * @param {Array} vocabulary
 * @param {{ setup?: string, modelo_al_brooks?: string, setup_termos_narrativa?: string }} result
 * @returns {Array}
 */
export function mergeSetupIntoVocabulary(vocabulary, result) {
  const canonical = result.setup?.trim()
  if (!canonical) return vocabulary

  const next = [...(vocabulary || [])]
  let entry = next.find((item) => item.canonical.toLowerCase() === canonical.toLowerCase())

  if (!entry) {
    entry = {
      canonical,
      aliases: [],
      modelo_al_brooks: result.modelo_al_brooks?.trim() || null
    }
    next.push(entry)
  } else if (result.modelo_al_brooks && !entry.modelo_al_brooks) {
    entry.modelo_al_brooks = result.modelo_al_brooks.trim()
  }

  const phrase = result.setup_termos_narrativa?.trim()
  if (
    phrase &&
    phrase.toLowerCase() !== canonical.toLowerCase() &&
    !entry.aliases.some((alias) => alias.toLowerCase() === phrase.toLowerCase())
  ) {
    entry.aliases = [phrase, ...entry.aliases].slice(0, MAX_ALIASES_PER_SETUP)
  }

  if (next.length > MAX_VOCAB_ENTRIES) {
    return next.slice(-MAX_VOCAB_ENTRIES)
  }

  return next
}

/**
 * Remove campo interno antes de enviar ao cliente.
 * @param {object} parsed
 */
export function stripAtlasInternalFields(parsed) {
  // eslint-disable-next-line no-unused-vars
  const { setup_termos_narrativa, ...forClient } = parsed
  return forClient
}
