/**
 * Script de Geração de Dados Sintéticos de Trading
 * 
 * Gera 500 operações simuladas com períodos de alta e baixa
 * seguindo as regras de negócio especificadas.
 * 
 * Uso: node scripts/generate-trades.js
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

// Funções auxiliares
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

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDateTime(date) {
  const dateStr = formatDate(date)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${dateStr} ${hours}:${minutes}:${seconds}`
}

function generateRandomDateIn2025() {
  const start = new Date(2025, 0, 2) // 2 Jan 2025
  const end = new Date(2025, 11, 9) // 9 Dec 2025
  const randomTime = start.getTime() + Math.random() * (end.getTime() - start.getTime())
  const date = new Date(randomTime)
  
  // Skip weekends
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1)
  }
  
  return date
}

function generateEntryTime(baseDate) {
  const entry = new Date(baseDate)
  const hour = randomInt(9, 16)
  const minute = randomInt(0, 59)
  const second = randomInt(0, 59)
  entry.setHours(hour, minute, second, 0)
  return entry
}

function generateExitTimeDayTrade(entryTime) {
  const exit = new Date(entryTime)
  const minutesLater = randomInt(1, 180)
  exit.setMinutes(exit.getMinutes() + minutesLater)
  
  // Cap at 17:30
  const maxExit = new Date(exit)
  maxExit.setHours(17, 30, 0, 0)
  
  if (exit > maxExit) {
    exit.setHours(17, randomInt(0, 30), randomInt(0, 59), 0)
  }
  
  return exit
}

function generateExitTimeSwingTrade(entryTime) {
  const exit = new Date(entryTime)
  const daysLater = randomInt(1, 60)
  exit.setDate(exit.getDate() + daysLater)
  
  // Skip weekends for exit
  while (exit.getDay() === 0 || exit.getDay() === 6) {
    exit.setDate(exit.getDate() + 1)
  }
  
  // Random exit time between 9:00-17:30
  const hour = randomInt(9, 17)
  const minute = hour === 17 ? randomInt(0, 30) : randomInt(0, 59)
  exit.setHours(hour, minute, randomInt(0, 59), 0)
  
  return exit
}

function generateTrade(index, trendBias) {
  // Select random asset
  const assetName = randomElement(Object.keys(ASSETS))
  const asset = ASSETS[assetName]
  
  // Operation type
  const tipo = randomElement(TIPOS_OPERACAO)
  
  // Setup
  const setup = randomElement(SETUPS)
  
  // Quantity
  const quantidade = randomInt(asset.qtyMin, asset.qtyMax)
  
  // Entry price (within range, rounded to step)
  const entryPrice = roundToStep(randomFloat(asset.priceMin, asset.priceMax), asset.step)
  
  // Calculate max price movement
  let maxMove
  if (assetName === 'PETR4') {
    // For stocks, limit is in R$, so convert to price movement
    maxMove = asset.maxPnLReais / quantidade
  } else {
    // For futures, limit is in points
    maxMove = asset.maxPnLPoints
  }
  
  // Generate P&L direction based on trend bias
  // trendBias: -1 to 1 (-1 = bearish, 0 = neutral, 1 = bullish)
  const winProbability = 0.5 + (trendBias * 0.25) // 25% to 75%
  const isWin = Math.random() < winProbability
  
  // Generate price movement
  const moveDirection = isWin ? 1 : -1
  const moveSize = roundToStep(randomFloat(asset.step, maxMove), asset.step)
  
  // Calculate exit price based on operation type
  let exitPrice
  if (tipo === 'Compra') {
    // Buy: profit if exit > entry
    exitPrice = entryPrice + (moveDirection * moveSize)
  } else {
    // Sell: profit if exit < entry
    exitPrice = entryPrice - (moveDirection * moveSize)
  }
  
  // Ensure exit price is within valid range
  exitPrice = Math.max(asset.priceMin, Math.min(asset.priceMax, exitPrice))
  exitPrice = roundToStep(exitPrice, asset.step)

  // --- NEW: Generate Target and Stop (Risk/Reward <= 1:10) ---
  // Define realistic stop ranges per asset
  let minStopDist, maxStopDist
  if (assetName === 'WDOFUT') { minStopDist = 2.0; maxStopDist = 10.0 }
  else if (assetName === 'WINFUT') { minStopDist = 50; maxStopDist = 300 }
  else { minStopDist = 0.10; maxStopDist = 0.50 } // PETR4

  const stopDistance = roundToStep(randomFloat(minStopDist, maxStopDist), asset.step)
  
  // Reward ratio between 1.0 and 10.0 (User limit)
  const rewardRatio = randomFloat(1.0, 10.0)
  const targetDistance = roundToStep(stopDistance * rewardRatio, asset.step)

  let preco_stop, preco_alvo
  if (tipo === 'Compra') {
    preco_stop = entryPrice - stopDistance
    preco_alvo = entryPrice + targetDistance
  } else {
    preco_stop = entryPrice + stopDistance
    preco_alvo = entryPrice - targetDistance
  }
  
  // Ensure Stop/Target are within asset technical limits (optional but good for realism)
  preco_stop = Math.max(asset.priceMin, Math.min(asset.priceMax, preco_stop))
  preco_alvo = Math.max(asset.priceMin, Math.min(asset.priceMax, preco_alvo))

  // Calculate costs
  let custoOperacional
  if (assetName === 'PETR4') {
    custoOperacional = quantidade * asset.costPerUnit
  } else {
    custoOperacional = quantidade * asset.costPerContract
  }
  custoOperacional = Math.round(custoOperacional * 100) / 100
  
  // Calculate IRRF (Day Trade only: 1% of profit)
  let irrfDescontado = 0
  const priceDiff = tipo === 'Compra' ? (exitPrice - entryPrice) : (entryPrice - exitPrice)
  const grossResult = priceDiff * asset.tickValue * quantidade / asset.step
  
  if (asset.isDayTrade && grossResult > 0) {
    irrfDescontado = Math.round(grossResult * 0.01 * 100) / 100
  }
  
  // Generate dates and times
  const baseDate = generateRandomDateIn2025()
  const entryTime = generateEntryTime(baseDate)
  
  let exitTime
  if (asset.isDayTrade) {
    exitTime = generateExitTimeDayTrade(entryTime)
  } else {
    exitTime = generateExitTimeSwingTrade(entryTime)
  }
  
  // Build trade object matching database schema
  return {
    ativo: assetName,
    tipo: tipo,
    quantidade: quantidade,
    preco_entrada: entryPrice,
    preco_saida: exitPrice,
    preco_alvo: preco_alvo, // New
    preco_stop: preco_stop, // New
    datetime_entrada: formatDateTime(entryTime),
    datetime_saida: formatDateTime(exitTime),
    custo_operacional: custoOperacional,
    irrf_descontado: irrfDescontado,
    setup: setup,
    notas: `Trade sintético #${index + 1} (R:R ${rewardRatio.toFixed(1)})`,
    screenshot_path: null
  }
}

function generateTrades(count) {
  const trades = []
  
  // Create trend periods for realistic data
  // Split into ~10 periods with varying trends
  const periodsCount = 10
  const tradesPerPeriod = Math.floor(count / periodsCount)
  
  for (let period = 0; period < periodsCount; period++) {
    // Generate trend bias for this period (-1 to 1)
    // Alternate between bullish and bearish with some neutral
    let trendBias
    if (period % 3 === 0) {
      trendBias = randomFloat(0.2, 0.6) // Bullish
    } else if (period % 3 === 1) {
      trendBias = randomFloat(-0.6, -0.2) // Bearish
    } else {
      trendBias = randomFloat(-0.2, 0.2) // Neutral
    }
    
    const startIdx = period * tradesPerPeriod
    const endIdx = period === periodsCount - 1 ? count : startIdx + tradesPerPeriod
    
    for (let i = startIdx; i < endIdx; i++) {
      trades.push(generateTrade(i, trendBias))
    }
  }
  
  // Sort by entry date
  trades.sort((a, b) => new Date(a.datetime_entrada) - new Date(b.datetime_entrada))
  
  return trades
}

// Generate and output
const trades = generateTrades(500)

// Output as JSON file directly to avoid encoding issues
const fs = require('fs');
const path = require('path');
const outputPath = path.join(__dirname, 'trades-500.json');

fs.writeFileSync(outputPath, JSON.stringify(trades, null, 2), 'utf8');
console.log(`✅ Arquivo gerado com sucesso: ${outputPath}`);
