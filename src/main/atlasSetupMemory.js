/**
 * Vocabulário de setups do ATLAS — padroniza nomes entre narrativas distintas.
 * Persistido em user_preferences (atlas_setup_vocabulary) e enriquecido com
 * setups já usados no diário.
 */

import { dbAll } from './utils/dbHelpers.js'
import { getPreference, setPreference } from './database/userPreferences.js'

const PREF_KEY = 'atlas_setup_vocabulary'
const MAX_VOCAB_ENTRIES = 80
const MAX_ALIASES_PER_SETUP = 8

/**
 * @returns {Promise<{ setupsFromHistory: string[], vocabulary: Array<{ canonical: string, aliases: string[], modelo_al_brooks?: string }> }>}
 */
export async function getSetupContextForAtlas() {
  const rows = await dbAll(
    `SELECT TRIM(setup) AS setup, COUNT(*) AS count
     FROM trades
     WHERE setup IS NOT NULL AND TRIM(setup) != ''
     GROUP BY UPPER(TRIM(setup))
     ORDER BY count DESC, setup ASC
     LIMIT 50`
  )

  const vocabulary = (await getPreference(PREF_KEY)) || []
  const setupsFromHistory = rows.map((r) => r.setup)

  return { setupsFromHistory, vocabulary }
}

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
    (s) => !vocabulary.some((v) => v.canonical.toLowerCase() === s.toLowerCase())
  )
  if (historyOnly.length > 0) {
    lines.push('Setups já usados no diário (reutilize o nome exato quando couber):')
    lines.push(historyOnly.map((s) => `- "${s}"`).join('\n'))
  }

  return lines.length > 0 ? lines.join('\n') : '(Nenhum setup registrado ainda — crie nomes curtos e consistentes, estilo Brooks.)'
}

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
 * @param {{ setup?: string, modelo_al_brooks?: string, setup_termos_narrativa?: string }} result
 */
export async function rememberAtlasSetup(result) {
  const canonical = result.setup?.trim()
  if (!canonical) return

  let vocabulary = (await getPreference(PREF_KEY)) || []
  let entry = vocabulary.find((v) => v.canonical.toLowerCase() === canonical.toLowerCase())

  if (!entry) {
    entry = {
      canonical,
      aliases: [],
      modelo_al_brooks: result.modelo_al_brooks?.trim() || null
    }
    vocabulary.push(entry)
  } else if (result.modelo_al_brooks && !entry.modelo_al_brooks) {
    entry.modelo_al_brooks = result.modelo_al_brooks.trim()
  }

  const phrase = result.setup_termos_narrativa?.trim()
  if (
    phrase &&
    phrase.toLowerCase() !== canonical.toLowerCase() &&
    !entry.aliases.some((a) => a.toLowerCase() === phrase.toLowerCase())
  ) {
    entry.aliases = [phrase, ...entry.aliases].slice(0, MAX_ALIASES_PER_SETUP)
  }

  if (vocabulary.length > MAX_VOCAB_ENTRIES) {
    vocabulary = vocabulary.slice(-MAX_VOCAB_ENTRIES)
  }

  await setPreference(PREF_KEY, vocabulary)
}

// ---------------------------------------------------------------------------
// MEMÓRIA DIÁRIA — contexto dos trades já registrados no mesmo dia
// ---------------------------------------------------------------------------

/**
 * Retorna os trades **finalizados hoje** (data local) em ordem cronológica.
 * Usado para dar contexto ao ATLAS quando o trader registra o 2º, 3º… trade.
 *
 * @returns {Promise<Array>}
 */
export async function getDailyContextForAtlas() {
  try {
    return await dbAll(`
      SELECT
        setup, tipo_operacao, contexto_mercado,
        estado_emocional, seguiu_plano, nota_execucao,
        modelo_al_brooks, contexto, execucao, aprendizado,
        datetime_saida
      FROM trades
      WHERE date(datetime_saida, 'localtime') = date('now', 'localtime')
        AND datetime_saida IS NOT NULL
      ORDER BY datetime_saida ASC
    `)
  } catch {
    // Falha silenciosa — não deve impedir a análise principal
    return []
  }
}

/**
 * Formata a lista de trades do dia em um bloco de texto para o prompt.
 * Retorna string vazia quando não há trades anteriores.
 *
 * @param {Array} trades
 * @returns {string}
 */
export function buildDailyContextBlock(trades) {
  if (!trades || trades.length === 0) return ''

  const lines = [
    '--- CONTEXTO DO DIA (trades já registrados hoje — use para entender referências como "após o último trade", "mercado continuou", etc.) ---'
  ]

  trades.forEach((t, i) => {
    lines.push(`\nTrade ${i + 1} do dia:`)
    if (t.setup)            lines.push(`  Setup: ${t.setup}`)
    if (t.tipo_operacao)    lines.push(`  Direção: ${t.tipo_operacao}`)
    if (t.contexto_mercado) lines.push(`  Contexto de mercado: ${t.contexto_mercado}`)
    if (t.modelo_al_brooks) lines.push(`  Modelo Brooks: ${t.modelo_al_brooks}`)
    if (t.seguiu_plano !== null && t.seguiu_plano !== undefined)
      lines.push(`  Seguiu o plano: ${t.seguiu_plano ? 'Sim' : 'Não'}`)
    if (t.nota_execucao)    lines.push(`  Nota execução: ${t.nota_execucao}/5`)
    if (t.estado_emocional) lines.push(`  Estado emocional: ${t.estado_emocional}`)
    if (t.contexto)         lines.push(`  Contexto/Gatilho: ${t.contexto.slice(0, 350)}`)
    if (t.execucao)         lines.push(`  Execução: ${t.execucao.slice(0, 250)}`)
    if (t.aprendizado)      lines.push(`  Lição: ${t.aprendizado.slice(0, 200)}`)
  })

  lines.push('\n--- FIM DO CONTEXTO DO DIA ---')
  return lines.join('\n')
}

// ---------------------------------------------------------------------------

/**
 * Corta texto no limite, preferindo fim de frase ou palavra.
 * @param {string} text
 * @param {number} maxLen
 */
export function truncateAtlasField(text, maxLen) {
  if (!text || text.length <= maxLen) return text || ''

  let cut = text.slice(0, maxLen)
  const lastSentence = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\n'), cut.lastIndexOf('! '), cut.lastIndexOf('? '))
  if (lastSentence > maxLen * 0.6) {
    return cut.slice(0, lastSentence + 1).trimEnd()
  }

  const lastSpace = cut.lastIndexOf(' ')
  if (lastSpace > maxLen * 0.75) {
    return cut.slice(0, lastSpace).trimEnd() + '…'
  }

  return cut.trimEnd() + '…'
}
