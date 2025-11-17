// src/main/database.js

// Importa as bibliotecas no formato ESM
import sqlite3 from 'sqlite3';
import path from 'path';
import { app } from 'electron';

// Habilita o modo "verbose" para melhores logs
const verboseSqlite3 = sqlite3.verbose();

// O caminho para o arquivo do banco de dados.
// Ele será salvo na pasta de dados do usuário (ex: AppData)
const dbPath = path.join(app.getPath('userData'), 'diario.db');

// Conecta ao banco de dados (ou cria o arquivo se ele não existir)
const db = new verboseSqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao abrir o banco de dados:', err.message);
  } else {
    console.log('Conectado ao banco de dados SQLite.');
    initializeDatabase();
  }
});

// Função para criar a tabela 'trades' se ela ainda não existir
function initializeDatabase() {
  const sqlCreateTable = `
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
      aprendizado TEXT
    );
  `;

  db.run(sqlCreateTable, (err) => {
    if (err) {
      console.error('Erro ao criar tabela:', err.message);
    } else {
      console.log('Tabela "trades" garantida.');
    }
  });
}

// Exporta o 'db' como padrão para ser usado em outros arquivos
export default db;