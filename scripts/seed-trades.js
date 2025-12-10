/**
 * Script de Seed para Popular o Banco de Dados com Trades Sintéticos
 *
 * Gera 500 trades realistas seguindo regras de negócio específicas.
 * Ativos: WDOFUT, WINFUT, PETR4
 * Inclui: Preço Entrada, Saída, Alvo e Stop
 */

import sqlite3 from 'sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import os from 'os'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Caminho para o banco de dados (DESENVOLVIMENTO)
const appName = 'diario-do-trader'
const userDataPath = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
const dbDir = path.join(userDataPath, appName)
const dbPath = path.join(dbDir, 'diario_dev.db') // Banco de desenvolvimento

// Criar diretório se não existir
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
}

console.log(`📦 Conectando ao banco: ${dbPath}`)

const db = new sqlite3.Database(dbPath)

// Configurações
const TOTAL_TRADES = 500

// Definições dos Ativos conforme especificado
const ATIVOS = {
  WDOFUT: {
    nome: 'WDOFUT',
    tipo: 'Futuro',
    minPreco: 5000,
    maxPreco: 5500,
    step: 0.5,
    valorTick: 10,
    custoPorContrato: 2.38,
    minQtd: 1,
    maxQtd: 5,
    maxPontos: 25 // Limite de lucro/prejuízo em pontos
  },
  WINFUT: {
    nome: 'WINFUT',
    tipo: 'Futuro',
    minPreco: 100000,
    maxPreco: 140000,
    step: 5,
    valorTick: 0.20,
    custoPorContrato: 1.50,
    minQtd: 1,
    maxQtd: 10,
    maxPontos: 1500 // Limite de lucro/prejuízo em pontos
  },
  PETR4: {
    nome: 'PETR4',
    tipo: 'Ação',
    minPreco: 20.00,
    maxPreco: 35.00,
    step: 0.01,
    valorTick: 1.00,
    custoPorAcao: 0.05, // R$ 5,00 por lote de 100
    minQtd: 1,
    maxQtd: 100,
    maxResultado: 1000 // Limite de lucro/prejuízo em R$
  }
}

const SETUPS = [
  'Pullback na EMA',
  'Compra de H1',
  'Compra de H2',
  'Venda de L1',
  'Venda de L2',
  'Inside Bar'
]

const TIPOS_OPERACAO = ['Compra', 'Venda']

// Helpers
const random = (min, max) => Math.random() * (max - min) + min
const randomInt = (min, max) => Math.floor(random(min, max + 1))
const randomChoice = (arr) => arr[randomInt(0, arr.length - 1)]

// Arredonda para o step mais próximo
const roundToStep = (value, step) => {
  return Math.round(value / step) * step
}

// Formata data no formato YYYY-MM-DD HH:MM:SS
const formatDateTime = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// Gera data aleatória no ano atual (2025)
const gerarDataAleatoria = () => {
  const year = 2025
  const month = randomInt(1, 11) // Janeiro a Novembro
  const day = randomInt(1, 28) // Evita problemas com meses curtos
  
  // Verificar se é dia útil (não domingo = 0, não sábado = 6)
  let date = new Date(year, month - 1, day)
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1)
  }
  
  return date
}

// Gera horários de entrada e saída válidos
const gerarHorarios = (baseDate) => {
  // Hora entrada: 09:00 a 16:00
  const horaEntrada = randomInt(9, 16)
  const minutoEntrada = randomInt(0, 59)
  
  const entrada = new Date(baseDate)
  entrada.setHours(horaEntrada, minutoEntrada, randomInt(0, 59))
  
  // Hora saída: 1 a 180 minutos após entrada
  const minutosApos = randomInt(1, 180)
  const saida = new Date(entrada)
  saida.setMinutes(saida.getMinutes() + minutosApos)
  
  // Restrição: Saída não pode ultrapassar 17:30
  const limiteSaida = new Date(baseDate)
  limiteSaida.setHours(17, 30, 0)
  
  if (saida > limiteSaida) {
    saida.setHours(17, 30, 0)
  }
  
  return { entrada, saida }
}

// Gera um trade realista conforme as regras
const gerarTrade = () => {
  // Escolhe ativo aleatoriamente
  const ativoKeys = Object.keys(ATIVOS)
  const ativoKey = randomChoice(ativoKeys)
  const ativo = ATIVOS[ativoKey]

  const tipoOperacao = randomChoice(TIPOS_OPERACAO)
  const setup = randomChoice(SETUPS)

  // Quantidade
  const qtdContratos = randomInt(ativo.minQtd, ativo.maxQtd)

  // Preço de entrada (arredondado para o step)
  const precoEntradaRaw = random(ativo.minPreco, ativo.maxPreco)
  const precoEntrada = roundToStep(precoEntradaRaw, ativo.step)

  // Calcular variação máxima em pontos
  let maxVariacao
  if (ativo.nome === 'PETR4') {
    // Para PETR4, maxResultado é em R$, precisamos converter para pontos
    maxVariacao = ativo.maxResultado / (ativo.valorTick * qtdContratos)
  } else {
    maxVariacao = ativo.maxPontos
  }

  // Gera risco/retorno entre 1:1 e 1:10
  const riskRewardRatio = random(1, 10)
  
  // Define o risco (stop) em pontos - entre 10% e 50% do max
  const riskPontos = roundToStep(random(maxVariacao * 0.1, maxVariacao * 0.5), ativo.step)
  
  // Define o alvo baseado no R:R
  const rewardPontos = roundToStep(riskPontos * riskRewardRatio, ativo.step)

  // Calcula preços de Stop e Alvo baseado na direção
  let precoStop, precoAlvo
  if (tipoOperacao === 'Compra') {
    // Compra: Stop abaixo da entrada, Alvo acima
    precoStop = roundToStep(precoEntrada - riskPontos, ativo.step)
    precoAlvo = roundToStep(precoEntrada + rewardPontos, ativo.step)
  } else {
    // Venda: Stop acima da entrada, Alvo abaixo
    precoStop = roundToStep(precoEntrada + riskPontos, ativo.step)
    precoAlvo = roundToStep(precoEntrada - rewardPontos, ativo.step)
  }

  // Gera variação real do trade (pode ser win ou loss)
  // Variação limitada pelo max permitido
  const variacaoReal = roundToStep(random(-maxVariacao, maxVariacao), ativo.step)
  
  // Preço de saída baseado na operação
  let precoSaida
  if (tipoOperacao === 'Compra') {
    precoSaida = precoEntrada + variacaoReal
  } else {
    precoSaida = precoEntrada - variacaoReal
  }

  // Garantir que preço de saída está dentro do range válido
  precoSaida = Math.max(ativo.minPreco * 0.9, Math.min(ativo.maxPreco * 1.1, precoSaida))
  precoSaida = roundToStep(precoSaida, ativo.step)

  // Garantir que stop e alvo estão em ranges válidos
  precoStop = Math.max(ativo.minPreco * 0.85, Math.min(ativo.maxPreco * 1.15, precoStop))
  precoAlvo = Math.max(ativo.minPreco * 0.85, Math.min(ativo.maxPreco * 1.15, precoAlvo))
  precoStop = roundToStep(precoStop, ativo.step)
  precoAlvo = roundToStep(precoAlvo, ativo.step)

  // Datas e horários
  const baseDate = gerarDataAleatoria()
  const { entrada, saida } = gerarHorarios(baseDate)

  // Custos
  let custoOperacional
  if (ativo.nome === 'PETR4') {
    custoOperacional = ativo.custoPorAcao * qtdContratos
  } else {
    custoOperacional = ativo.custoPorContrato * qtdContratos
  }

  // Calcular resultado bruto para IRRF
  const pontos = tipoOperacao === 'Compra'
    ? precoSaida - precoEntrada
    : precoEntrada - precoSaida
  const bruto = pontos * ativo.valorTick * qtdContratos
  const irrf = bruto > 0 ? bruto * 0.01 : 0

  // Tempos gráficos comuns
  const temposGraficos = ['1m', '2m', '5m', '15m', '30m', '1h']

  return {
    ativo: ativo.nome,
    tipo_ativo: ativo.tipo,
    valor_tick: ativo.valorTick,
    qtd_contratos: qtdContratos,
    tipo_operacao: tipoOperacao,
    tempo_grafico: randomChoice(temposGraficos),
    datetime_entrada: formatDateTime(entrada),
    datetime_saida: formatDateTime(saida),
    preco_entrada: precoEntrada.toFixed(2),
    preco_saida: precoSaida.toFixed(2),
    preco_alvo: precoAlvo.toFixed(2),
    preco_stop: precoStop.toFixed(2),
    custo_operacional: custoOperacional.toFixed(2),
    irrf_descontado: irrf.toFixed(2),
    setup: setup
  }
}

// Cria a tabela se não existir
const criarTabela = () => {
  return new Promise((resolve, reject) => {
    db.run(`
      CREATE TABLE IF NOT EXISTS trades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        categoria TEXT,
        ativo TEXT NOT NULL,
        tipo_ativo TEXT,
        valor_tick REAL NOT NULL,
        qtd_contratos REAL NOT NULL,
        tipo_operacao TEXT NOT NULL,
        tipo_ordem TEXT,
        tempo_grafico TEXT,
        datetime_entrada TEXT NOT NULL,
        datetime_saida TEXT,
        preco_entrada REAL NOT NULL,
        preco_saida REAL,
        preco_alvo REAL,
        preco_stop REAL,
        custo_operacional REAL,
        irrf_descontado REAL,
        path_imagem TEXT,
        path_video TEXT,
        setup TEXT,
        contexto TEXT,
        execucao TEXT,
        aprendizado TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `, (err) => {
      if (err) reject(err)
      else {
        console.log('✅ Tabela trades criada/verificada.')
        resolve()
      }
    })
  })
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
          preco_entrada, preco_saida, preco_alvo, preco_stop,
          custo_operacional, irrf_descontado, setup
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)

      let insertados = 0
      const estatisticas = {
        WDOFUT: 0,
        WINFUT: 0,
        PETR4: 0,
        wins: 0,
        losses: 0
      }

      for (let i = 0; i < TOTAL_TRADES; i++) {
        const trade = gerarTrade()

        // Estatísticas
        estatisticas[trade.ativo]++
        const pontos = trade.tipo_operacao === 'Compra'
          ? parseFloat(trade.preco_saida) - parseFloat(trade.preco_entrada)
          : parseFloat(trade.preco_entrada) - parseFloat(trade.preco_saida)
        if (pontos > 0) estatisticas.wins++
        else if (pontos < 0) estatisticas.losses++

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
          trade.preco_alvo,
          trade.preco_stop,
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
          resolve({ total: insertados, estatisticas })
        }
      })
    })
  })
}

// Executa o seed
criarTabela()
  .then(() => inserirTrades())
  .then(({ total, estatisticas }) => {
    const winRate = ((estatisticas.wins / total) * 100).toFixed(1)
    
    console.log(`📊 Estatísticas do Seed:`)
    console.log(`   • Total de trades: ${total}`)
    console.log(`   • Win Rate: ${winRate}%`)
    console.log(`   • WDOFUT: ${estatisticas.WDOFUT} trades`)
    console.log(`   • WINFUT: ${estatisticas.WINFUT} trades`)
    console.log(`   • PETR4: ${estatisticas.PETR4} trades`)
    console.log(`   • Período: 2025`)
    console.log(`   • Setups: Pullback na EMA, H1, H2, L1, L2, Inside Bar`)
    console.log(`   • Inclui: Preço Alvo e Preço Stop (R:R 1:1 a 1:10)\n`)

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
