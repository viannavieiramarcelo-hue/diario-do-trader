/**
 * Script de Seed para Popular o Banco de Dados com Trades Aleatórios
 *
 * Gera 500 trades realistas distribuídos ao longo de 6 meses.
 */

import sqlite3 from 'sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import os from 'os'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Caminho para o banco de dados (mesmo local que o Electron usa)
// Electron usa: app.getPath('userData') que geralmente é:
// Windows: C:\Users\{username}\AppData\Roaming\{appName}
const appName = 'diario-do-trader'
const userDataPath = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
const dbPath = path.join(userDataPath, appName, 'diario.db')

console.log(`📦 Conectando ao banco: ${dbPath}`)

const db = new sqlite3.Database(dbPath)

// Configurações
const TOTAL_TRADES = 500
const WIN_RATE = 0.55 // 55% de trades vencedores

const ATIVOS = [
  { nome: 'WDOFUT', tick: 10, minPreco: 5000, maxPreco: 5500 },
  { nome: 'WINFUT', tick: 0.2, minPreco: 125000, maxPreco: 135000 }
]

const SETUPS = [
  'PULLBACK NA MÉDIA',
  'ROMPIMENTO DE TOPO',
  'ROMPIMENTO DE FUNDO',
  'REVERSÃO EM SUPORTE',
  'REVERSÃO EM RESISTÊNCIA',
  'PIVÔ DE ALTA',
  'PIVÔ DE BAIXA',
  'TAPE READING',
  'ENGOLFO',
  'MARTELO/DOJI'
]

const TIPOS_OPERACAO = ['Compra', 'Venda']

// Helpers
const random = (min, max) => Math.random() * (max - min) + min
const randomInt = (min, max) => Math.floor(random(min, max + 1))
const randomChoice = (arr) => arr[randomInt(0, arr.length - 1)]
const formatDateTime = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// Gera data aleatória entre maio e novembro de 2025
// Concentra em horários de mercado (9h-17h)
const gerarDataAleatoria = (index, total) => {
  const inicio = new Date('2025-05-01T09:00:00')
  const fim = new Date('2025-11-26T17:00:00')

  // Distribui uniformemente ao longo do período
  const progress = index / total
  const timestamp = inicio.getTime() + (fim.getTime() - inicio.getTime()) * progress

  const date = new Date(timestamp)

  // Ajusta para horário de mercado (9h-17h)
  const hour = randomInt(9, 17)
  const minute = randomInt(0, 59)

  date.setHours(hour, minute, randomInt(0, 59))

  return date
}

// Gera um trade realista
const gerarTrade = (index) => {
  const ativo = randomChoice(ATIVOS)
  const tipoOperacao = randomChoice(TIPOS_OPERACAO)
  const setup = randomChoice(SETUPS)

  // Define se será win ou loss
  const isWin = Math.random() < WIN_RATE

  // Preços
  const precoEntrada = random(ativo.minPreco, ativo.maxPreco)

  // Variação de pontos baseada no ativo
  let variacaoPontos
  if (ativo.nome === 'WDOFUT') {
    variacaoPontos = isWin ? randomInt(10, 50) : -randomInt(10, 40)
  } else {
    variacaoPontos = isWin ? randomInt(100, 500) : -randomInt(100, 400)
  }

  // Ajusta direção baseado em compra/venda
  const multiplicador = tipoOperacao === 'Compra' ? 1 : -1
  const precoSaida = precoEntrada + variacaoPontos * multiplicador

  // Datas
  const dataEntrada = gerarDataAleatoria(index, TOTAL_TRADES)
  const dataSaida = new Date(dataEntrada)
  dataSaida.setMinutes(dataSaida.getMinutes() + randomInt(5, 180)) // Trade dura 5min a 3h

  // Quantidade de contratos (1-3)
  const qtdContratos = randomInt(1, 3)

  // Custos
  const custoOperacional = random(5, 15) // R$ 5-15

  // IRRF (1% do lucro bruto, se houver lucro)
  const pontos = (precoSaida - precoEntrada) * multiplicador
  const bruto = pontos * ativo.tick * qtdContratos
  const irrf = bruto > 0 ? bruto * 0.01 : 0

  return {
    ativo: ativo.nome,
    tipo_ativo: 'Futuro',
    valor_tick: ativo.tick,
    qtd_contratos: qtdContratos,
    tipo_operacao: tipoOperacao,
    tempo_grafico: randomChoice(['1m', '2m', '5m', '15m', '30m', '1h']),
    datetime_entrada: formatDateTime(dataEntrada),
    datetime_saida: formatDateTime(dataSaida),
    preco_entrada: precoEntrada.toFixed(2),
    preco_saida: precoSaida.toFixed(2),
    custo_operacional: custoOperacional.toFixed(2),
    irrf_descontado: irrf.toFixed(2),
    setup: setup
  }
}

// Insert trades no banco
const inserirTrades = async () => {
  console.log(`\n🎲 Gerando ${TOTAL_TRADES} trades aleatórios...\n`)

  return new Promise((resolve, reject) => {
    db.serialize(() => {
      const stmt = db.prepare(`
        INSERT INTO trades (
          ativo, tipo_ativo, valor_tick, qtd_contratos, tipo_operacao,
          tempo_grafico, datetime_entrada, datetime_saida,
          preco_entrada, preco_saida, custo_operacional, irrf_descontado, setup
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)

      let insertados = 0

      for (let i = 0; i < TOTAL_TRADES; i++) {
        const trade = gerarTrade(i)

        stmt.run(
          trade.ativo,
          trade.tipo_ativo,
          trade.valor_tick,
          trade.qtd_contratos,
          trade.tipo_operacao,
          trade.tempo_grafico,
          trade.datetime_entrada,
          trade.datetime_saida,
          trade.preco_entrada,
          trade.preco_saida,
          trade.custo_operacional,
          trade.irrf_descontado,
          trade.setup,
          (err) => {
            if (err) {
              console.error(`❌ Erro ao inserir trade ${i + 1}:`, err.message)
            } else {
              insertados++

              // Progress bar
              if (insertados % 50 === 0 || insertados === TOTAL_TRADES) {
                const percent = ((insertados / TOTAL_TRADES) * 100).toFixed(1)
                const bar =
                  '█'.repeat(Math.floor(insertados / 10)) +
                  '░'.repeat(50 - Math.floor(insertados / 10))
                process.stdout.write(`\r[${bar}] ${percent}% (${insertados}/${TOTAL_TRADES})`)
              }
            }
          }
        )
      }

      stmt.finalize((err) => {
        if (err) reject(err)
        else {
          console.log(`\n\n✅ ${insertados} trades inseridos com sucesso!\n`)
          resolve(insertados)
        }
      })
    })
  })
}

// Executa o seed
inserirTrades()
  .then((total) => {
    console.log(`📊 Estatísticas do Seed:`)
    console.log(`   • Total de trades: ${total}`)
    console.log(`   • Win rate alvo: ${(WIN_RATE * 100).toFixed(1)}%`)
    console.log(`   • Período: Maio - Novembro 2025`)
    console.log(`   • Ativos: WDOFUT, WINFUT\n`)

    db.close(() => {
      console.log('🔒 Banco de dados fechado.\n')
      process.exit(0)
    })
  })
  .catch((err) => {
    console.error('\n❌ Erro durante o seed:', err)
    db.close()
    process.exit(1)
  })
