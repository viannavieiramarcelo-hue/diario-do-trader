/**
 * Script para popular banco de dados com trades aleatórios
 * 
 * Limpa todos os trades existentes e cria 500 trades aleatórios
 * seguindo diretrizes específicas para testes.
 */

import sqlite3 from 'sqlite3'
import path from 'path'
import os from 'os'

const verboseSqlite3 = sqlite3.verbose()
// Caminho típico do Electron userData
const userDataPath = path.join(os.homedir(), 'AppData', 'Roaming', 'diario-do-trader')
const dbPath = path.join(userDataPath, 'diario.db')

console.log(`Usando banco de dados: ${dbPath}`)

// Função para gerar número aleatório entre min e max
function randomBetween(min, max) {
  return Math.random() * (max - min) + min
}

// Função para gerar número inteiro aleatório entre min e max (inclusive)
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

// Função para arredondar para múltiplo de 5
function roundToMultiple(value, multiple) {
  return Math.round(value / multiple) * multiple
}

// Função para gerar data/hora aleatória nos últimos 6 meses
function generateRandomDateTime() {
  const now = new Date()
  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(now.getMonth() - 6)
  
  const randomTime = randomBetween(sixMonthsAgo.getTime(), now.getTime())
  return new Date(randomTime)
}

// Função para formatar data para o banco (YYYY-MM-DD HH:mm:ss)
function formatDateTime(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// Função para gerar um trade aleatório
function generateRandomTrade() {
  const tipo_operacao = randomInt(0, 1) === 0 ? 'Compra' : 'Venda'
  const qtd_contratos = randomInt(1, 5)
  
  // Preço de entrada ajustado para garantir que ±25 pontos fique dentro de [4970, 5630]
  // Faixa segura: [4995, 5605] para permitir variação de ±25
  const preco_entrada = parseFloat(randomBetween(4995, 5605).toFixed(2))
  
  // Determinar ganho/perda (max 25 pontos, garantido)
  const maxPontos = 25
  const pontos = parseFloat(randomBetween(-maxPontos, maxPontos).toFixed(2))
  
  // Calcular preço de saída baseado no tipo de operação
  let preco_saida
  if (tipo_operacao === 'Compra') {
    preco_saida = preco_entrada + pontos
  } else {
    preco_saida = preco_entrada - pontos
  }
  
  // Arredondar saída (não precisa mais de clamp pois já está garantido dentro da faixa)
  preco_saida = parseFloat(preco_saida.toFixed(2))
  
  // Alvo: múltiplo de 5 a favor, mas < 25
  const alvoOffset = roundToMultiple(randomBetween(5, 20), 5) // 5, 10, 15, ou 20
  const preco_alvo = tipo_operacao === 'Compra' 
    ? preco_entrada + alvoOffset 
    : preco_entrada - alvoOffset
  
  // Stop: múltiplo de 5 contra, mas < 25
  const stopOffset = roundToMultiple(randomBetween(5, 20), 5) // 5, 10, 15, ou 20
  const preco_stop = tipo_operacao === 'Compra'
    ? preco_entrada - stopOffset
    : preco_entrada + stopOffset
  
  // Datas
  const data_entrada = generateRandomDateTime()
  const datetime_entrada = formatDateTime(data_entrada)
  
  // Saída no mesmo dia, max 60 minutos depois
  const duracaoMinutos = randomInt(1, 60)
  const data_saida = new Date(data_entrada.getTime() + duracaoMinutos * 60000)
  const datetime_saida = formatDateTime(data_saida)
  
  // Valores fixos
  const valor_tick = 10 // WDOFUT tem tick de 10
  
  // Custo operacional: 2.38 por contrato
  const custo_operacional = parseFloat((qtd_contratos * 2.38).toFixed(2))
  
  // Calcular resultado bruto
  const pontos_resultado = tipo_operacao === 'Compra' 
    ? preco_saida - preco_entrada 
    : preco_entrada - preco_saida
  const resultado_bruto = pontos_resultado * valor_tick * qtd_contratos
  
  // IRRF: 1% * (resultado_bruto - custo_operacional)
  const irrf_descontado = parseFloat((Math.max(0, resultado_bruto - custo_operacional) * 0.01).toFixed(2))
  
  return {
    ativo: 'WDOFUT',
    tipo_operacao,
    datetime_entrada,
    datetime_saida,
    preco_entrada,
    preco_saida,
    preco_alvo,
    preco_stop,
    qtd_contratos,
    valor_tick,
    custo_operacional,
    irrf_descontado,
    setup: 'Trade Aleatório',
    contexto: `Gerado automaticamente - Duração: ${duracaoMinutos}min`,
    execucao: 'Trade de teste',
    aprendizado: 'Trade gerado para população de dados'
  }
}

// Função principal
async function populateDatabase() {
  const db = new verboseSqlite3.Database(dbPath)
  
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      console.log('🗑️  Limpando trades existentes...')
      
      // Limpar tabela de trades
      db.run('DELETE FROM trades', (err) => {
        if (err) {
          console.error('❌ Erro ao limpar trades:', err)
          reject(err)
          return
        }
        
        console.log('✓ Trades limpos com sucesso!')
        console.log('📊 Gerando 500 trades aleatórios...')
        
        // Preparar statement de inserção
        const stmt = db.prepare(`
          INSERT INTO trades (
            ativo, tipo_operacao, datetime_entrada, datetime_saida,
            preco_entrada, preco_saida, preco_alvo, preco_stop,
            qtd_contratos, valor_tick, custo_operacional, irrf_descontado,
            setup, contexto, execucao, aprendizado
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        
        // Gerar e inserir 500 trades
        for (let i = 0; i < 500; i++) {
          const trade = generateRandomTrade()
          
          stmt.run(
            trade.ativo,
            trade.tipo_operacao,
            trade.datetime_entrada,
            trade.datetime_saida,
            trade.preco_entrada,
            trade.preco_saida,
            trade.preco_alvo,
            trade.preco_stop,
            trade.qtd_contratos,
            trade.valor_tick,
            trade.custo_operacional,
            trade.irrf_descontado,
            trade.setup,
            trade.contexto,
            trade.execucao,
            trade.aprendizado
          )
          
          if ((i + 1) % 100 === 0) {
            console.log(`  ➤ ${i + 1} trades criados...`)
          }
        }
        
        stmt.finalize((err) => {
          if (err) {
            console.error('❌ Erro ao inserir trades:', err)
            reject(err)
          } else {
            console.log('✓ 500 trades criados com sucesso!')
            
            // Verificar contagem
            db.get('SELECT COUNT(*) as count FROM trades', (err, row) => {
              if (err) {
                console.error('❌ Erro ao verificar contagem:', err)
              } else {
                console.log(`📈 Total de trades no banco: ${row.count}`)
              }
              
              db.close(() => {
                console.log('✓ Banco de dados fechado')
                resolve()
              })
            })
          }
        })
      })
    })
  })
}

// Executar
console.log('🚀 Iniciando population do banco de dados...')
populateDatabase()
  .then(() => {
    console.log('🎉 Population concluída com sucesso!')
    process.exit(0)
  })
  .catch((err) => {
    console.error('❌ Erro na population:', err)
    process.exit(1)
  })
