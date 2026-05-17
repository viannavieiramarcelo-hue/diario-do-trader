/**
 * Database Helper Functions
 * Promisified wrappers for SQLite operations
 */

import db, { initializeDatabase } from '../database.js'
import logger from '../logger.js'

/**
 * Helper para padronizar respostas IPC
 * Wraps promises with consistent success/error structure
 */
export const ipcResponse = (promise) => {
  return promise
    .then((res) => ({ success: true, ...res }))
    .catch((err) => {
      logger.error('[IPC ERROR]', err)
      return {
        success: false,
        message: err.message || 'Erro desconhecido no servidor.',
        errors: err.errors || null
      }
    })
}

/**
 * Executes SQL that modifies data (INSERT, UPDATE, DELETE)
 * @param {string} sql - SQL statement
 * @param {Array} params - Parameters for the query
 * @returns {Promise<{lastID: number, changes: number}>}
 */
export const dbRun = async (sql, params) => {
  await initializeDatabase()
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err)
      else resolve({ lastID: this.lastID, changes: this.changes })
    })
  })
}

/**
 * Fetches a single row
 * @param {string} sql - SQL statement
 * @param {Array} params - Parameters for the query
 * @returns {Promise<Object|undefined>}
 */
export const dbGet = async (sql, params) => {
  await initializeDatabase()
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err)
      else resolve(row)
    })
  })
}

/**
 * Fetches all matching rows
 * @param {string} sql - SQL statement
 * @param {Array} params - Parameters for the query
 * @returns {Promise<Array>}
 */
export const dbAll = async (sql, params) => {
  await initializeDatabase()
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err)
      else resolve(rows)
    })
  })
}
