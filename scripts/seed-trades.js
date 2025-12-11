/**
 * Script para Popular o Banco de Dados com Trades Sintéticos
 * 
 * Gera 500 trades e insere diretamente no banco SQLite via IPC
 * 
 * Uso: npm run dev (rodar o app) e executar este script via console
 * OU: Importar o JSON gerado pelo generate-trades.js
 * 
 * Este arquivo exporta a função para uso no ambiente Electron
 */

// Configuração dos Ativos
const ASSETS = {
  WDOFUT: {
    tipo: 'Futuro',
    priceMin: 5000,
    priceMax: 5500,
    step: 0.5,
    tickValue: 10.0,
    costPerContract: 2.38,
    qtyMin: 1,
    qtyMax: 5,
    maxPnLPoints: 25,
    isDayTrade: true
  },
  WINFUT: {
    tipo: 'Futuro',
    priceMin: 100000,
    priceMax: 140000,
    step: 5,
    tickValue: 0.20,
    costPerContract: 1.50,
    qtyMin: 1,
    qtyMax: 10,
    maxPnLPoints: 1500,
    isDayTrade: true
  },
  PETR4: {
    tipo: 'Ação',
    priceMin: 20.0,
    priceMax: 35.0,
    step: 0.01,
    tickValue: 1.0,
    costPerUnit: 0.05,
    qtyMin: 1,
    qtyMax: 100,
    maxPnLReais: 1000,
    isDayTrade: false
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

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomFloat(min, max) {
  return Math.random() * (max - min) + min
}

function roundToStep(value, step) {
  return Math.round(value / step) * step
}

function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

function formatDateTime(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

function generateRandomDateIn2025() {
  const start = new Date(2025, 0, 2)
  const end = new Date(2025, 11, 9)
  const randomTime = start.getTime() + Math.random() * (end.getTime() - start.getTime())
  const date = new Date(randomTime)
  
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1)
  }
  
  return date
}

function generateEntryTime(baseDate) {
  const entry = new Date(baseDate)
  entry.setHours(randomInt(9, 16), randomInt(0, 59), randomInt(0, 59), 0)
  return entry
}

function generateExitTimeDayTrade(entryTime) {
  const exit = new Date(entryTime)
  exit.setMinutes(exit.getMinutes() + randomInt(1, 180))
  
  const maxExit = new Date(exit)
  maxExit.setHours(17, 30, 0, 0)
  
  if (exit > maxExit) {
    exit.setHours(17, randomInt(0, 30), randomInt(0, 59), 0)
  }
  
  return exit
}

function generateExitTimeSwingTrade(entryTime) {
  const exit = new Date(entryTime)
  exit.setDate(exit.getDate() + randomInt(1, 60))
  
  while (exit.getDay() === 0 || exit.getDay() === 6) {
    exit.setDate(exit.getDate() + 1)
  }
  
  exit.setHours(randomInt(9, 17), randomInt(0, 59), randomInt(0, 59), 0)
  if (exit.getHours() === 17) exit.setMinutes(randomInt(0, 30))
  
  return exit
}

function generateTrade(index, trendBias) {
  const assetName = randomElement(Object.keys(ASSETS))
  const asset = ASSETS[assetName]
  const tipo = randomElement(TIPOS_OPERACAO)
  const setup = randomElement(SETUPS)
  const quantidade = randomInt(asset.qtyMin, asset.qtyMax)
  const entryPrice = roundToStep(randomFloat(asset.priceMin, asset.priceMax), asset.step)
  
  let maxMove
  if (assetName === 'PETR4') {
    maxMove = asset.maxPnLReais / quantidade
  } else {
    maxMove = asset.maxPnLPoints
  }
  
  const winProbability = 0.5 + (trendBias * 0.25)
  const isWin = Math.random() < winProbability
  const moveDirection = isWin ? 1 : -1
  const moveSize = roundToStep(randomFloat(asset.step, maxMove), asset.step)
  
  let exitPrice
  if (tipo === 'Compra') {
    exitPrice = entryPrice + (moveDirection * moveSize)
  } else {
    exitPrice = entryPrice - (moveDirection * moveSize)
  }
  
  exitPrice = Math.max(asset.priceMin, Math.min(asset.priceMax, exitPrice))
  exitPrice = roundToStep(exitPrice, asset.step)
  
  let custoOperacional
  if (assetName === 'PETR4') {
    custoOperacional = quantidade * asset.costPerUnit
  } else {
    custoOperacional = quantidade * asset.costPerContract
  }
  custoOperacional = Math.round(custoOperacional * 100) / 100
  
  let irrfDescontado = 0
  const priceDiff = tipo === 'Compra' ? (exitPrice - entryPrice) : (entryPrice - exitPrice)
  const grossResult = priceDiff * asset.tickValue * quantidade / asset.step
  
  if (asset.isDayTrade && grossResult > 0) {
    irrfDescontado = Math.round(grossResult * 0.01 * 100) / 100
  }
  
  const baseDate = generateRandomDateIn2025()
  const entryTime = generateEntryTime(baseDate)
  const exitTime = asset.isDayTrade ? generateExitTimeDayTrade(entryTime) : generateExitTimeSwingTrade(entryTime)
  
  return {
    ativo: assetName,
    tipo: tipo,
    quantidade: quantidade,
    preco_entrada: entryPrice,
    preco_saida: exitPrice,
    datetime_entrada: formatDateTime(entryTime),
    datetime_saida: formatDateTime(exitTime),
    custo_operacional: custoOperacional,
    irrf_descontado: irrfDescontado,
    setup: setup,
    notas: `Trade sintético #${index + 1}`,
    screenshot_path: null
  }
}

function generateAllTrades(count = 500) {
  const trades = []
  const periodsCount = 10
  const tradesPerPeriod = Math.floor(count / periodsCount)
  
  for (let period = 0; period < periodsCount; period++) {
    let trendBias
    if (period % 3 === 0) {
      trendBias = randomFloat(0.2, 0.6)
    } else if (period % 3 === 1) {
      trendBias = randomFloat(-0.6, -0.2)
    } else {
      trendBias = randomFloat(-0.2, 0.2)
    }
    
    const startIdx = period * tradesPerPeriod
    const endIdx = period === periodsCount - 1 ? count : startIdx + tradesPerPeriod
    
    for (let i = startIdx; i < endIdx; i++) {
      trades.push(generateTrade(i, trendBias))
    }
  }
  
  trades.sort((a, b) => new Date(a.datetime_entrada) - new Date(b.datetime_entrada))
  return trades
}

/**
 * Executa a inserção de trades via window.api
 * Para ser chamado no console do DevTools do Electron
 */
async function seedDatabase() {
  if (typeof window === 'undefined' || !window.api) {
    console.error('Este script deve ser executado no DevTools do Electron')
    return
  }
  
  console.log('🚀 Gerando 500 trades sintéticos...')
  const trades = generateAllTrades(500)
  
  console.log('📝 Inserindo trades no banco de dados...')
  let success = 0
  let errors = 0
  
  for (let i = 0; i < trades.length; i++) {
    try {
      await window.api.addTrade(trades[i])
      success++
      if ((i + 1) % 50 === 0) {
        console.log(`✅ ${i + 1}/${trades.length} trades inseridos...`)
      }
    } catch (err) {
      errors++
      console.error(`❌ Erro no trade ${i + 1}:`, err)
    }
  }
  
  console.log(`\n🎉 Concluído! ${success} trades inseridos, ${errors} erros.`)
  console.log('📊 Recarregue a página para ver os novos dados.')
}

// Expor para uso global no console
if (typeof window !== 'undefined') {
  window.seedDatabase = seedDatabase
  window.generateAllTrades = generateAllTrades
  console.log('💡 Execute window.seedDatabase() para popular o banco com 500 trades')
}

// Para uso com Node.js (exportar JSON)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { generateAllTrades, seedDatabase }
}
