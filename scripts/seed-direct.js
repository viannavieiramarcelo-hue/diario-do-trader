/**
 * Script de Inserção Direta no Banco de Dados (Node.js)
 * 
 * Este script lê o arquivo trades-500.json e insere diretamente
 * no arquivo SQLite, sem depender do Electron.
 * 
 * Uso: node scripts/seed-direct.js
 */

const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Caminho do banco de dados (DEV)
// Confirmado via ls: C:\Users\Marcelo\AppData\Roaming\diario-do-trader\diario_dev.db
const DB_PATH = path.join(process.env.APPDATA, 'diario-do-trader', 'diario_dev.db');
const JSON_PATH = path.join(__dirname, 'trades-500.json');

console.log(`📂 Lendo dados de: ${JSON_PATH}`);
console.log(`📂 Conectando ao banco: ${DB_PATH}`);

if (!fs.existsSync(JSON_PATH)) {
  console.error('❌ Arquivo trades-500.json não encontrado. Execute generate-trades.js primeiro.');
  process.exit(1);
}

const trades = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const db = new sqlite3.Database(DB_PATH);

  db.serialize(() => {
    // Ensure table exists (Replicate migration 001)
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
      )
    `, (err) => {
        if (err) console.error('Erro ao criar tabela:', err);
    });

    console.log(`🚀 Inserindo ${trades.length} registros...`);
    
    db.run('BEGIN TRANSACTION');
    
    // Clear existing to avoid duplicates in this run? 
    // User requested "Generate a dataset", implying fresh.
    db.run('DELETE FROM trades');
    
    const stmt = db.prepare(`
      INSERT INTO trades (
        ativo, tipo_operacao, qtd_contratos, valor_tick, preco_entrada, preco_saida, 
        preco_alvo, preco_stop,
        datetime_entrada, datetime_saida, custo_operacional, 
        irrf_descontado, setup, contexto, path_imagem
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
  
  let inserted = 0;
  let errors = 0;
  
  trades.forEach(t => {
    // Determine tick value
    let valorTick = 0;
    if (t.ativo === 'WDOFUT') valorTick = 10.0;
    else if (t.ativo === 'WINFUT') valorTick = 0.20;
    else if (t.ativo === 'PETR4') valorTick = 1.0;

    try {
      stmt.run(
        t.ativo,
        t.tipo, // Maps to tipo_operacao
        t.quantidade, // Maps to qtd_contratos
        valorTick, // New required field
        t.preco_entrada,
        t.preco_saida,
        t.preco_alvo,
        t.preco_stop,
        t.datetime_entrada,
        t.datetime_saida,
        t.custo_operacional,
        t.irrf_descontado,
        t.setup,
        t.notas, // Maps to contexto
        null, // Maps to path_imagem
        (err) => {
            if (err) {
                console.error('Erro ao inserir:', err.message);
                errors++;
            } else {
                inserted++;
            }
        }
      );
    } catch (e) {
      console.error(e);
      errors++;
    }
  });
  
  stmt.finalize();
  
    db.run('COMMIT', (err) => {
      if (err) {
        console.error('❌ Erro no commit:', err);
      } else {
        console.log(`✅ Sucesso! ${inserted} trades inseridos.`);
        console.log(`⚠️ Erros: ${errors}`);
      }
      db.close();
    });
  });

