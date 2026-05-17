/**
 * Helpers idempotentes para colunas ATLAS na tabela trades.
 */

/**
 * @param {import('sqlite3').Database} sqliteDb
 * @param {string} table
 * @param {string} column
 * @param {string} sqlType
 * @returns {Promise<void>}
 */
export function addColumnIfMissing(sqliteDb, table, column, sqlType) {
  return new Promise((resolve, reject) => {
    sqliteDb.all(`PRAGMA table_info(${table})`, [], (err, rows) => {
      if (err) {
        reject(err)
        return
      }
      if (rows.some((r) => r.name === column)) {
        resolve()
        return
      }
      sqliteDb.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${sqlType}`, (alterErr) => {
        if (alterErr) reject(alterErr)
        else resolve()
      })
    })
  })
}

/**
 * @param {import('sqlite3').Database} sqliteDb
 * @returns {Promise<void>}
 */
export async function ensureTradesAtlasColumns(sqliteDb) {
  await addColumnIfMissing(sqliteDb, 'trades', 'narrativa_bruta', 'TEXT')
  await addColumnIfMissing(sqliteDb, 'trades', 'atlas_analysis', 'TEXT')
  await addColumnIfMissing(sqliteDb, 'trades', 'modelo_al_brooks', 'TEXT')
  await addColumnIfMissing(sqliteDb, 'trades', 'mfe', 'REAL')
  await addColumnIfMissing(sqliteDb, 'trades', 'mae', 'REAL')
}
