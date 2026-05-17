/**
 * User Preferences System
 *
 * Manages user preferences stored in SQLite database.
 * Used for storing settings like backup location, intervals, etc.
 *
 * @module database/userPreferences
 */

import db, { initializeDatabase } from '../database.js'
import logger from '../logger.js'

/**
 * Default preferences
 */
const DEFAULT_PREFERENCES = {
  backup_location: null, // null = use default location
  backup_interval_hours: 8,
  account_capital: 0, // Capital da conta (R$), 0 = não configurado
  /** Máx. % do capital que a soma dos 1R do mesmo dia pode atingir (0 = desligado) */
  daily_risk_limit_pct: 0,
  gemini_api_key: '', // Chave da API do Gemini para o ATLAS
  /** ISO timestamp do último "marcar revisado" na Página de Performance (P2.4) */
  stats_last_reviewed_at: null,
  /** Array de IDs de bento cards escondidos pelo usuário na Performance (P2.3) */
  stats_hidden_cards: [],
  /** Vocabulário de setups padronizados pelo ATLAS ({ canonical, aliases[], modelo_al_brooks? }) */
  atlas_setup_vocabulary: []
}

/**
 * Initializes the user_preferences table if it doesn't exist
 *
 * @returns {Promise<void>}
 */
export async function initializePreferencesTable() {
  await initializeDatabase()
  return new Promise((resolve, reject) => {
    db.run(
      `
      CREATE TABLE IF NOT EXISTS user_preferences (
        key TEXT PRIMARY KEY,
        value TEXT,
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `,
      (err) => {
        if (err) {
          logger.error('Error creating user_preferences table:', err)
          reject(err)
        } else {
          logger.info('✓ User preferences table initialized')
          resolve()
        }
      }
    )
  })
}

/**
 * Gets a preference value
 *
 * @param {string} key - Preference key
 * @returns {Promise<any>} Preference value (parsed from JSON) or default value
 */
export async function getPreference(key) {
  await initializeDatabase()
  return new Promise((resolve, reject) => {
    db.get('SELECT value FROM user_preferences WHERE key = ?', [key], (err, row) => {
      if (err) {
        logger.error(`Error getting preference ${key}:`, err)
        reject(err)
        return
      }

      if (row && row.value !== null) {
        try {
          resolve(JSON.parse(row.value))
        } catch {
          resolve(row.value)
        }
      } else {
        // Return default value if exists
        resolve(DEFAULT_PREFERENCES[key] ?? null)
      }
    })
  })
}

/**
 * Sets a preference value
 *
 * @param {string} key - Preference key
 * @param {any} value - Preference value (will be JSON stringified)
 * @returns {Promise<void>}
 */
export async function setPreference(key, value) {
  await initializeDatabase()
  const jsonValue = JSON.stringify(value)

  return new Promise((resolve, reject) => {
    db.run(
      `
      INSERT INTO user_preferences (key, value, updated_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = datetime('now')
    `,
      [key, jsonValue],
      (err) => {
        if (err) {
          logger.error(`Error setting preference ${key}:`, err)
          reject(err)
        } else {
          logger.info(`Preference updated: ${key}`)
          resolve()
        }
      }
    )
  })
}

/**
 * Gets all preferences as an object
 *
 * @returns {Promise<Object>} All preferences merged with defaults
 */
export async function getAllPreferences() {
  await initializeDatabase()
  return new Promise((resolve, reject) => {
    db.all('SELECT key, value FROM user_preferences', [], (err, rows) => {
      if (err) {
        logger.error('Error getting all preferences:', err)
        reject(err)
        return
      }

      // Start with defaults
      const preferences = { ...DEFAULT_PREFERENCES }

      // Override with stored values
      if (rows) {
        rows.forEach((row) => {
          try {
            preferences[row.key] = JSON.parse(row.value)
          } catch {
            preferences[row.key] = row.value
          }
        })
      }

      resolve(preferences)
    })
  })
}

/**
 * Deletes a preference (resets to default)
 *
 * @param {string} key - Preference key
 * @returns {Promise<void>}
 */
export async function deletePreference(key) {
  await initializeDatabase()
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM user_preferences WHERE key = ?', [key], (err) => {
      if (err) {
        logger.error(`Error deleting preference ${key}:`, err)
        reject(err)
      } else {
        logger.info(`Preference deleted: ${key}`)
        resolve()
      }
    })
  })
}

/**
 * Resets all preferences to defaults
 *
 * @returns {Promise<void>}
 */
export async function resetAllPreferences() {
  await initializeDatabase()
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM user_preferences', [], (err) => {
      if (err) {
        logger.error('Error resetting preferences:', err)
        reject(err)
      } else {
        logger.info('All preferences reset to defaults')
        resolve()
      }
    })
  })
}

/**
 * Export default preferences for reference
 */
export { DEFAULT_PREFERENCES }
