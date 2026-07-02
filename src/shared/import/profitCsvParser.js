/**
 * Parser de relatórios CSV do Profit Pro (Nelogica).
 * Portável: Node (Buffer) e browser (ArrayBuffer / Uint8Array / string).
 *
 * @module shared/import/profitCsvParser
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

const TICK_BY_PREFIX = [
  { prefix: /^WIN[A-Z]\d+$/, tickValue: 0.2, tipoAtivo: 'Futuro' },
  { prefix: /^WDO[A-Z]\d+$/, tickValue: 10, tipoAtivo: 'Futuro' },
  { prefix: /^IND[A-Z]\d+$/, tickValue: 1, tipoAtivo: 'Futuro' },
  { prefix: /^DOL[A-Z]\d+$/, tickValue: 50, tipoAtivo: 'Futuro' }
]

function stripAccents(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function toUint8Array(input) {
  if (input == null) return new Uint8Array(0)
  if (typeof input === 'string') return null
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
  }
  if (input instanceof ArrayBuffer) return new Uint8Array(input)
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
  }
  throw new Error('parseProfitCsv espera string, Buffer, ArrayBuffer ou Uint8Array')
}

/**
 * Decodifica bytes Latin-1 / Windows-1252 (compatível com browser e Node).
 * @param {Buffer|ArrayBuffer|Uint8Array} buffer
 */
export function decodeLatin1(buffer) {
  const bytes = toUint8Array(buffer)
  if (!bytes) {
    throw new Error('decodeLatin1 espera bytes (Buffer, ArrayBuffer ou Uint8Array)')
  }
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(buffer)) {
    return buffer.toString('latin1')
  }
  let out = ''
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i])
  }
  return out
}

function decodeCsvInput(input) {
  if (typeof input === 'string') return input
  return decodeLatin1(input)
}

export function parseBrNumber(raw) {
  if (raw === null || raw === undefined) return null
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null

  const str = String(raw).trim()
  if (!str || str === '-' || str === ' - ') return null

  const negParens = /^\((.+)\)$/.exec(str)
  const cleaned = (negParens ? '-' + negParens[1] : str).replace(/\s/g, '')

  let normalized
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else if (/\.\d{3}$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '')
  } else {
    normalized = cleaned
  }

  const num = parseFloat(normalized)
  return Number.isFinite(num) ? num : null
}

export function parseBrDateTime(raw) {
  if (!raw || typeof raw !== 'string') return null
  const m = /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(raw.trim())
  if (!m) return null

  const [, dd, mm, yyyy, hh, mi] = m
  const day = parseInt(dd, 10)
  const month = parseInt(mm, 10)
  const year = parseInt(yyyy, 10)
  const hour = parseInt(hh, 10)
  const minute = parseInt(mi, 10)

  if (day < 1 || day > 31 || month < 1 || month > 12) return null
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null
  if (year < 1900 || year > 2100) return null

  const iso = `${yyyy}-${mm}-${dd}T${hh}:${mi}:00`
  const probe = new Date(iso)
  if (Number.isNaN(probe.getTime())) return null

  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:00`
}

/**
 * Normaliza códigos de contratos futuros do Profit para o padrão do projeto.
 * Ex.: WINQ26 -> WINFUT, WDOQ26 -> WDOFUT. Demais códigos são apenas
 * normalizados para maiúsculas sem alteração.
 */
export function normalizeFutureAsset(ativo) {
  if (!ativo || typeof ativo !== 'string') return ativo
  const upper = ativo.trim().toUpperCase()
  if (/^WIN[A-Z]\d+$/.test(upper)) return 'WINFUT'
  if (/^WDO[A-Z]\d+$/.test(upper)) return 'WDOFUT'
  return upper
}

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

function findHeaderIndex(lines) {
  for (let i = 0; i < lines.length; i++) {
    const normalized = stripAccents(lines[i])
    if (normalized.startsWith('ativo;') || normalized.startsWith('"ativo";')) {
      return i
    }
  }
  return -1
}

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

  const missing = Object.entries(map)
    .filter(([, idx]) => idx === -1)
    .map(([k]) => k)

  if (missing.length > 0) return null
  return map
}

function isValidAssetCode(ativo) {
  return typeof ativo === 'string' && /^[A-Z0-9]+$/.test(ativo)
}

function round2(value) {
  if (!Number.isFinite(value)) return null
  return Math.round(value * 100) / 100
}

/**
 * @param {Buffer|ArrayBuffer|Uint8Array|string} input
 */
export function parseProfitCsv(input) {
  const text = decodeCsvInput(input)
  const rawLines = text.split(/\r?\n/)
  const lines = rawLines.map((l) => l.trim())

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

    const tipoOperacao = lado === 'C' ? 'Compra' : 'Venda'
    const precoEntrada = lado === 'C' ? precoCompra : precoVenda
    const precoSaida = lado === 'C' ? precoVenda : precoCompra

    const ativo = normalizeFutureAsset(ativoRaw)
    const { valor_tick: tickInferido, tipo_ativo: tipoAtivo } = inferTickFromAsset(ativoRaw)
    const warnings = []
    if (tickInferido === null) {
      warnings.push(
        `Valor do tick não inferido para ${ativoRaw} — defina manualmente após importar`
      )
    }

    const pontos = lado === 'C' ? precoSaida - precoEntrada : precoEntrada - precoSaida
    const bruto = tickInferido !== null ? round2(pontos * tickInferido * qtdCompra) : null

    trades.push({
      categoria: 'Day Trade',
      tipo_ativo: tipoAtivo,
      tipo_ordem: 'Mercado',
      tempo_grafico: '5m',
      ativo,
      tipo_operacao: tipoOperacao,
      datetime_entrada: datetimeEntrada,
      datetime_saida: datetimeSaida,
      preco_entrada: precoEntrada,
      preco_saida: precoSaida,
      qtd_contratos: qtdCompra,
      valor_tick: tickInferido,
      custo_operacional: 0,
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
