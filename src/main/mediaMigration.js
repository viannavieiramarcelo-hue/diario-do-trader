/**
 * Sistema de Migrações
 *
 * Migra dados Base64 do banco de dados para filesystem
 * na primeira execução após a atualização.
 */

import db, { initializeDatabase } from './database.js'
import logger from './logger.js'
import { saveMediaFile } from './mediaManager.js'

/**
 * Verifica se uma string é Base64
 *
 * @param {string} str - String a verificar
 * @returns {boolean}
 */
function isBase64(str) {
  if (!str || typeof str !== 'string') return false
  return str.startsWith('data:image/') || str.startsWith('data:video/')
}

/**
 * Migra um trade com mídia Base64 para filesystem
 *
 * @param {object} trade - Trade com path_imagem e/ou path_video em Base64
 * @returns {Promise<{success: boolean, updatedFields: object}>}
 */
async function migrateTrade(trade) {
  const updatedFields = {}

  try {
    // Migra imagem se for Base64
    if (isBase64(trade.path_imagem)) {
      logger.info(`Migrando imagem do trade ${trade.id}...`)
      try {
        const result = await saveMediaFile(trade.path_imagem, 'image')

        if (result.success) {
          updatedFields.path_imagem = result.path
        } else {
          logger.warn(`Falha ao migrar imagem do trade ${trade.id}, mantendo Base64`)
          // Mantém Base64 como fallback
        }
      } catch (error) {
        logger.warn(`Falha ao migrar imagem do trade ${trade.id}, mantendo Base64`, error)
      }
    }

    // Migra vídeo se for Base64
    if (isBase64(trade.path_video)) {
      logger.info(`Migrando vídeo do trade ${trade.id}...`)
      try {
        const result = await saveMediaFile(trade.path_video, 'video')

        if (result.success) {
          updatedFields.path_video = result.path
        } else {
          logger.warn(`Falha ao migrar vídeo do trade ${trade.id}, mantendo Base64`)
        }
      } catch (error) {
        logger.warn(`Falha ao migrar vídeo do trade ${trade.id}, mantendo Base64`, error)
      }
    }

    // Atualiza banco se houve alterações
    if (Object.keys(updatedFields).length > 0) {
      await new Promise((resolve, reject) => {
        const fields = Object.keys(updatedFields)
          .map((k) => `${k} = ?`)
          .join(', ')
        const values = [...Object.values(updatedFields), trade.id]

        db.run(`UPDATE trades SET ${fields} WHERE id = ?`, values, (err) =>
          err ? reject(err) : resolve()
        )
      })
    }

    return { success: true, updatedFields }
  } catch (error) {
    logger.error(`Erro ao migrar trade ${trade.id}:`, error)
    return { success: false, updatedFields: {} }
  }
}

/**
 * Executa migração completa de todos os trades
 *
 * @returns {Promise<{migrated: number, errors: number, skipped: number}>}
 */
export async function runMigration() {
  await initializeDatabase()
  logger.info('Iniciando migração de mídia Base64 para filesystem...')

  let migrated = 0
  let errors = 0
  let skipped = 0

  try {
    const trades = await new Promise((resolve, reject) => {
      db.all('SELECT id, path_imagem, path_video FROM trades', (err, rows) => {
        if (err) {
          logger.error('Erro ao buscar trades para migração:', err)
          reject(err)
        } else {
          resolve(rows)
        }
      })
    })

    if (!trades || trades.length === 0) {
      logger.info('Nenhum trade encontrado para migração')
      return { migrated: 0, errors: 0, skipped: 0 }
    }

    // Migra trades sequencialmente para evitar sobrecarga
    for (const trade of trades) {
      const needsMigration = isBase64(trade.path_imagem) || isBase64(trade.path_video)

      if (!needsMigration) {
        skipped++
        continue
      }

      const result = await migrateTrade(trade)

      if (result.success && Object.keys(result.updatedFields).length > 0) {
        migrated++
      } else if (!result.success) {
        errors++
      } else {
        skipped++
      }
    }

    logger.info(`Migração concluída: ${migrated} migrados, ${errors} erros, ${skipped} ignorados`)
    return { migrated, errors, skipped }
  } catch (error) {
    logger.error('Erro fatal na migração:', error)
    return { migrated: 0, errors: errors + 1, skipped: skipped } // Increment errors if a fatal error occurs
  }
}

/**
 * Verifica se há trades que precisam de migração
 *
 * @returns {Promise<boolean>}
 */
export async function needsMigration() {
  await initializeDatabase()
  return new Promise((resolve) => {
    db.all('SELECT path_imagem, path_video FROM trades LIMIT 100', (err, trades) => {
      if (err || !trades) {
        resolve(false)
        return
      }

      const hasMigration = trades.some((t) => isBase64(t.path_imagem) || isBase64(t.path_video))

      resolve(hasMigration)
    })
  })
}
