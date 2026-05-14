/**
 * Parser de relatórios CSV do Profit Pro (Nelogica).
 *
 * Formato esperado:
 * - Encoding: Windows-1252 / Latin-1 (cabeçalho com acentos vem como bytes 0xE7 etc.)
 * - Separador de coluna: `;`
 * - Primeiras linhas são metadados (Conta / Titular / Data) + linha em branco
 * - A 5ª linha (ou primeira que começa com `Ativo`) é o cabeçalho
 * - Decimal brasileiro: ponto como milhar, vírgula como decimal (ex: `180.880,00`)
 * - Datas no formato `dd/MM/yyyy HH:mm:ss`
 *
 * Regra de direção (definida pelo usuário e validada com 3 trades do CSV):
 * - `Lado = C` (Compra): trader comprou primeiro → preço de entrada = "Preço Compra"
 * - `Lado = V` (Venda): trader vendeu primeiro → preço de entrada = "Preço Venda"
 * - preço de saída é sempre o "outro lado"
 *
 * @module import/profitCsvParser
 */

import { readFile } from 'fs/promises'

/**
 * Cabeçalhos esperados (após normalização para minúsculas e sem acentos).
 * A ordem das colunas pode variar; usamos detecção por nome.
 */
const HEADER_TOKENS = {
  ativo: 'ativo',
  abertura: 'abertura',
  fechamento: 'fechamento',
  qtdCompra: 'qtd compra',
  qtdVenda: 'qtd venda',
  lado: 'lado',
  precoCompra: 'preco compra',
  precoVenda: 'preco venda'
}

/**
 * Tabela de tick value por prefixo de ativo (B3).
 * `null` significa que não inferimos automaticamente (trader confirma manualmente).
 */
const TICK_BY_PREFIX = [
  { prefix: /^WIN[A-Z]\d+$/, tickValue: 0.2, tipoAtivo: 'Futuro' }, // Mini índice (R$ 0,20/ponto)
  { prefix: /^WDO[A-Z]\d+$/, tickValue: 10, tipoAtivo: 'Futuro' }, // Mini dólar (R$ 10/ponto)
  { prefix: /^IND[A-Z]\d+$/, tickValue: 1, tipoAtivo: 'Futuro' }, // Índice cheio
  { prefix: /^DOL[A-Z]\d+$/, tickValue: 50, tipoAtivo: 'Futuro' } // Dólar cheio
]

/**
 * Remove acentos para comparação robusta de cabeçalhos.
 * @param {string} value
 * @returns {string}
 */
function stripAccents(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Decodifica um Buffer assumindo encoding Windows-1252 (padrão do Profit Pro no Brasil).
 * O Node tem suporte nativo a 'latin1', que é o mesmo charmap nos primeiros 256 pontos.
 *
 * @param {Buffer} buffer
 * @returns {string}
 */
export function decodeLatin1(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new Error('decodeLatin1 espera um Buffer')
  }
  return buffer.toString('latin1')
}

/**
 * Converte número no formato brasileiro (`180.880,00`) para Number.
 * Aceita também valores com sinal negativo, parênteses, ou já em formato simples.
 *
 * @param {string|number} raw
 * @returns {number|null} null se não for parseável
 */
export function parseBrNumber(raw) {
  if (raw === null || raw === undefined) return null
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null

  const str = String(raw).trim()
  if (!str || str === '-' || str === ' - ') return null

  // Remove parênteses (representação alternativa de negativos)
  const negParens = /^\((.+)\)$/.exec(str)
  const cleaned = (negParens ? '-' + negParens[1] : str).replace(/\s/g, '')

  // Se contém vírgula, vírgula é decimal e ponto é milhar
  // Se NÃO contém vírgula, ponto pode ser decimal (formato US) ou milhar.
  // Para segurança no contexto Profit (PT-BR), tratamos ponto sem vírgula como milhar
  // SOMENTE quando há mais de 3 dígitos depois do ponto (ex: 180.880 = milhar).
  let normalized
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else if (/\.\d{3}$/.test(cleaned)) {
    // ex: "180.880" → 180880 (milhar)
    normalized = cleaned.replace(/\./g, '')
  } else {
    normalized = cleaned
  }

  const num = parseFloat(normalized)
  return Number.isFinite(num) ? num : null
}

/**
 * Converte data BR `dd/MM/yyyy HH:mm:ss` para `YYYY-MM-DD HH:MM:00`
 * (segundos truncados para 0, conforme regra de UX: "apenas hh:mm").
 *
 * @param {string} raw
 * @returns {string|null} Data SQLite ou null se inválida
 */
export function parseBrDateTime(raw) {
  if (!raw || typeof raw !== 'string') return null
  const m = /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(raw.trim())
  if (!m) return null

  const [, dd, mm, yyyy, hh, mi] = m
  // Validação básica (1..31 / 1..12 / 0..23 / 0..59)
  const day = parseInt(dd, 10)
  const month = parseInt(mm, 10)
  const year = parseInt(yyyy, 10)
  const hour = parseInt(hh, 10)
  const minute = parseInt(mi, 10)

  if (day < 1 || day > 31 || month < 1 || month > 12) return null
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null
  if (year < 1900 || year > 2100) return null

  // Constroi e verifica que o JS aceita
  const iso = `${yyyy}-${mm}-${dd}T${hh}:${mi}:00`
  const probe = new Date(iso)
  if (Number.isNaN(probe.getTime())) return null

  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:00`
}

/**
 * Infere tick value e tipo do ativo a partir do código (WINM26, WDOM26 etc).
 *
 * @param {string} ativo
 * @returns {{ valor_tick: number|null, tipo_ativo: string }}
 */
export function inferTickFromAsset(ativo) {
  if (!ativo || typeof ativo !== 'string') {
    return { valor_tick: null, tipo_ativo: 'Futuro' }
  }
  const upper = ativo.trim().toUpperCase()
  for (const entry of TICK_BY_PREFIX) {
    if (entry.prefix.test(upper)) {
      return { valor_tick: entry.tickValue, tipo_ativo: entry.tipoAtivo }
    }
  }
  return { valor_tick: null, tipo_ativo: 'Futuro' }
}

/**
 * Encontra o índice da linha de cabeçalho.
 * @param {string[]} lines
 * @returns {number} índice ou -1
 */
function findHeaderIndex(lines) {
  for (let i = 0; i < lines.length; i++) {
    const normalized = stripAccents(lines[i])
    if (normalized.startsWith('ativo;') || normalized.startsWith('"ativo";')) {
      return i
    }
  }
  return -1
}

/**
 * Mapeia colunas do header para índices.
 * @param {string} headerLine
 * @returns {Object<string, number>|null}
 */
function buildColumnMap(headerLine) {
  const cols = headerLine.split(';').map((c) => stripAccents(c.replace(/"/g, '')))

  const findCol = (token) => cols.findIndex((c) => c === token)
  const map = {
    ativo: findCol(HEADER_TOKENS.ativo),
    abertura: findCol(HEADER_TOKENS.abertura),
    fechamento: findCol(HEADER_TOKENS.fechamento),
    qtdCompra: findCol(HEADER_TOKENS.qtdCompra),
    qtdVenda: findCol(HEADER_TOKENS.qtdVenda),
    lado: findCol(HEADER_TOKENS.lado),
    precoCompra: findCol(HEADER_TOKENS.precoCompra),
    precoVenda: findCol(HEADER_TOKENS.precoVenda)
  }

  // Todas colunas essenciais devem existir
  const missing = Object.entries(map)
    .filter(([, idx]) => idx === -1)
    .map(([k]) => k)

  if (missing.length > 0) return null
  return map
}

/**
 * Valida que o ativo bate com o padrão aceito pelo validador server-side.
 * Validador aceita: `/^[A-Z0-9]+$/`. Não aceita espaços, hífens etc.
 */
function isValidAssetCode(ativo) {
  return typeof ativo === 'string' && /^[A-Z0-9]+$/.test(ativo)
}

/**
 * Parseia o conteúdo bruto do CSV Profit Pro e retorna trades prontos para
 * importação. Linhas inválidas ou em aberto são filtradas, mas contabilizadas.
 *
 * Cada trade retornado inclui:
 *   - Campos prontos para `add-trade` (categoria, ativo, tipos, preços, datas, qtd, tick)
 *   - `_meta.lineNumber`: número da linha no CSV original (para feedback ao usuário)
 *   - `_meta.bruto`: P&L bruto em R$ (para anti-duplicidade e preview)
 *   - `_meta.pontos`: pontos da operação (para preview)
 *   - `_meta.warnings`: array de avisos não-bloqueantes
 *
 * @param {Buffer|string} input - Conteúdo do arquivo (Buffer em latin1 ou string já decodificada)
 * @returns {{
 *   trades: Array<Object>,
 *   skipped: Array<{lineNumber: number, reason: string}>,
 *   headerMissing: boolean,
 *   accountMeta: { conta: string|null, titular: string|null, dataRelatorio: string|null }
 * }}
 */
export function parseProfitCsv(input) {
  const text = Buffer.isBuffer(input) ? decodeLatin1(input) : String(input || '')
  const rawLines = text.split(/\r?\n/)
  const lines = rawLines.map((l) => l.trim())

  // Metadados do cabeçalho (linhas antes do CSV propriamente dito)
  const accountMeta = { conta: null, titular: null, dataRelatorio: null }
  for (const line of lines.slice(0, 5)) {
    const matchConta = /^Conta:\s*(.+)$/i.exec(line)
    const matchTitular = /^Titular:\s*(.+)$/i.exec(line)
    const matchData = /^Data:\s*(.+)$/i.exec(line)
    if (matchConta) accountMeta.conta = matchConta[1].trim()
    if (matchTitular) accountMeta.titular = matchTitular[1].trim()
    if (matchData) accountMeta.dataRelatorio = matchData[1].trim()
  }

  const headerIdx = findHeaderIndex(lines)
  if (headerIdx === -1) {
    return { trades: [], skipped: [], headerMissing: true, accountMeta }
  }

  const columnMap = buildColumnMap(lines[headerIdx])
  if (!columnMap) {
    return { trades: [], skipped: [], headerMissing: true, accountMeta }
  }

  const trades = []
  const skipped = []

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i]
    if (!line) continue

    const cols = line.split(';')
    if (cols.length < 8) {
      skipped.push({ lineNumber: i + 1, reason: 'Linha com colunas insuficientes' })
      continue
    }

    const ativoRaw = (cols[columnMap.ativo] || '').trim().toUpperCase()
    const lado = (cols[columnMap.lado] || '').trim().toUpperCase()
    const aberturaRaw = cols[columnMap.abertura]
    const fechamentoRaw = cols[columnMap.fechamento]
    const qtdCompra = parseBrNumber(cols[columnMap.qtdCompra])
    const qtdVenda = parseBrNumber(cols[columnMap.qtdVenda])
    const precoCompra = parseBrNumber(cols[columnMap.precoCompra])
    const precoVenda = parseBrNumber(cols[columnMap.precoVenda])

    // === Validações que descartam a linha ===
    if (!isValidAssetCode(ativoRaw)) {
      skipped.push({
        lineNumber: i + 1,
        reason: `Ativo "${ativoRaw}" inválido (apenas letras maiúsculas e números são aceitos)`
      })
      continue
    }

    if (lado !== 'C' && lado !== 'V') {
      skipped.push({ lineNumber: i + 1, reason: `Lado desconhecido: "${lado}"` })
      continue
    }

    const datetimeEntrada = parseBrDateTime(aberturaRaw)
    const datetimeSaida = parseBrDateTime(fechamentoRaw)
    if (!datetimeEntrada) {
      skipped.push({ lineNumber: i + 1, reason: 'Data de abertura inválida' })
      continue
    }
    if (!datetimeSaida) {
      // Decisão do usuário: ignorar operações em aberto
      skipped.push({ lineNumber: i + 1, reason: 'Operação em aberto (sem fechamento)' })
      continue
    }

    if (!qtdCompra || !qtdVenda || qtdCompra !== qtdVenda) {
      skipped.push({
        lineNumber: i + 1,
        reason: 'Quantidade de compra ≠ quantidade de venda (operação não totalmente fechada)'
      })
      continue
    }

    if (!precoCompra || !precoVenda) {
      skipped.push({ lineNumber: i + 1, reason: 'Preços de compra/venda ausentes' })
      continue
    }

    // === Aplica a regra de direção ===
    // Lado=C → entrada=Preço Compra, saída=Preço Venda
    // Lado=V → entrada=Preço Venda,  saída=Preço Compra
    const tipoOperacao = lado === 'C' ? 'Compra' : 'Venda'
    const precoEntrada = lado === 'C' ? precoCompra : precoVenda
    const precoSaida = lado === 'C' ? precoVenda : precoCompra

    // Tick inferido
    const { valor_tick: tickInferido, tipo_ativo: tipoAtivo } = inferTickFromAsset(ativoRaw)
    const warnings = []
    if (tickInferido === null) {
      warnings.push(`Valor do tick não inferido para ${ativoRaw} — defina manualmente após importar`)
    }

    // === P&L bruto (apenas para preview e cálculo de IRRF estimado) ===
    // Não persiste isso no banco; serve para o trader confirmar e para inferir IRRF.
    const pontos =
      lado === 'C' ? precoSaida - precoEntrada : precoEntrada - precoSaida
    const bruto = tickInferido !== null ? round2(pontos * tickInferido * qtdCompra) : null

    trades.push({
      // Defaults forçados (decisões do usuário)
      categoria: 'Day Trade',
      tipo_ativo: tipoAtivo,
      tipo_ordem: 'Mercado',
      tempo_grafico: '5m',

      // Vindos do CSV
      ativo: ativoRaw,
      tipo_operacao: tipoOperacao,
      datetime_entrada: datetimeEntrada,
      datetime_saida: datetimeSaida,
      preco_entrada: precoEntrada,
      preco_saida: precoSaida,
      qtd_contratos: qtdCompra,
      valor_tick: tickInferido,

      // Custos: trader preenche manualmente após importar
      custo_operacional: 0,

      // IRRF estimado (1% × max(0, bruto - 0)). Será recalculado quando trader
      // preencher custo manualmente e clicar em "Inferir IRRF".
      irrf_descontado: bruto !== null && bruto > 0 ? round2(bruto * 0.01) : 0,

      _meta: {
        lineNumber: i + 1,
        bruto,
        pontos: round2(pontos),
        warnings
      }
    })
  }

  return {
    trades,
    skipped,
    headerMissing: false,
    accountMeta
  }
}

/**
 * Lê um arquivo CSV do disco e retorna o resultado do parse.
 *
 * @param {string} filePath
 * @returns {Promise<ReturnType<typeof parseProfitCsv>>}
 */
export async function parseProfitCsvFile(filePath) {
  const buffer = await readFile(filePath)
  return parseProfitCsv(buffer)
}

function round2(value) {
  if (!Number.isFinite(value)) return null
  return Math.round(value * 100) / 100
}
