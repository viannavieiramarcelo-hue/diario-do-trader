/**
 * Módulo de Banco de Dados
 *
 * Gerencia conexão SQLite e sistema de migrations.
 *
 * @module database
 */

import sqlite3 from 'sqlite3'
import path from 'path'
import { app } from 'electron'
import { applyMigrations, listAppliedMigrations } from './database/migrationSystem.js'
import migrations from './database/migrations/index.js'

const verboseSqlite3 = sqlite3.verbose()

// Caminho do banco de dados
const dbPath = path.join(app.getPath('userData'), 'diario.db')

console.log(`Banco de dados: ${dbPath}`)

// Conecta ao banco de dados
const db = new verboseSqlite3.Database(dbPath, async (err) => {
  if (err) {
    console.error('❌ Erro ao abrir o banco de dados:', err.message)
  } else {
    console.log('✓ Conectado ao banco de dados SQLite')

    // Habilita foreign keys (importante para integridade)
    db.run('PRAGMA foreign_keys = ON')

    // Habilita WAL mode para melhor performance em concorrência
    db.run('PRAGMA journal_mode = WAL')

    try {
      // Aplica migrations pendentes
      const result = await applyMigrations(migrations)
      console.log(
        `Migrations: ${result.applied} aplicadas, ${result.skipped} já existentes, ${result.errors} erros`
      )

      if (result.errors > 0) {
        console.error('❌ Erro ao aplicar migrations. Verifique os logs.')
      }

      // Lista migrations aplicadas
      const applied = await listAppliedMigrations()
      console.log(`Total de migrations no banco: ${applied.length}`)
    } catch (error) {
      console.error('❌ Erro no sistema de migrations:', error)
    }
  }
})

/**
 * Exporta instância do banco de dados
 *
 * @type {sqlite3.Database}
 */
export default db

/**
 * Fecha conexão com o banco de dados
 *
 * @returns {Promise<void>}
 */
export function closeDatabase() {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        console.error('Erro ao fechar banco de dados:', err)
        reject(err)
      } else {
        console.log('✓ Banco de dados fechado')
        resolve()
      }
    })
  })
}
