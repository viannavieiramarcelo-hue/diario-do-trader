/**
 * Sistema de Backup Automático
 *
 * Gerencia backups do banco de dados SQLite com:
 * - Backups periódicos automáticos
 * - Rotação de backups antigos
 * - Backup sob demanda
 * - Restauração de backups
 * - Verificação de integridade
 *
 * @module database/backupSystem
 */

import fs from 'fs/promises'
import fsSync from 'fs' // Keep fsSync for synchronous operations
import path from 'path'
import { app } from 'electron'
import db, { closeDatabase } from '../database.js'
import logger from '../logger.js'

/**
 * Configurações do sistema de backup
 */
const BACKUP_CONFIG = {
  // Diretório de backups
  backupDir: path.join(app.getPath('userData'), 'backups'),

  // Máximo de backups a manter (rotação)
  maxBackups: 10,

  // Intervalo de backup automático (em milissegundos)
  // 24 horas = 24 * 60 * 60 * 1000
  autoBackupInterval: 24 * 60 * 60 * 1000,

  // Prefixo dos arquivos de backup
  backupPrefix: 'diario_backup_',

  // Extensão dos arquivos
  backupExtension: '.db'
}

/**
 * Inicializa diretório de backups
 *
 * @returns {Promise<void>}
 */
export async function initializeBackupSystem() {
  try {
    if (!fsSync.existsSync(BACKUP_CONFIG.backupDir)) {
      fsSync.mkdirSync(BACKUP_CONFIG.backupDir, { recursive: true })
    }
    logger.info('✓ Sistema de backup inicializado:', { backupDir: BACKUP_CONFIG.backupDir })
  } catch (error) {
    logger.error('❌ Erro ao inicializar sistema de backup:', error)
    throw error
  }
}

/**
 * Gera nome de arquivo de backup com timestamp
 *
 * @returns {string} Nome do arquivo (ex: diario_backup_20251118_161530.db)
 */
function generateBackupFilename() {
  const now = new Date()
  const timestamp = now
    .toISOString()
    .replace(/:/g, '')
    .replace(/\..+/, '')
    .replace('T', '_')
    .slice(0, 15) // YYYYMMDD_HHMMSS

  return `${BACKUP_CONFIG.backupPrefix}${timestamp}${BACKUP_CONFIG.backupExtension}`
}

/**
 * Cria backup do banco de dados
 *
 * @param {object} options - Opções do backup
 * @param {boolean} [options.compress=false] - Se deve comprimir o backup
 * @returns {Promise<{success: boolean, path?: string, size?: number, error?: string}>}
 */
export async function createBackup() {
  const startTime = Date.now()

  try {
    // Gera nome do arquivo
    const filename = generateBackupFilename()
    const backupPath = path.join(BACKUP_CONFIG.backupDir, filename)

    // Caminho do banco atual
    const dbPath = path.join(app.getPath('userData'), 'diario.db')

    // Verifica se banco existe
    try {
      await fs.access(dbPath)
    } catch {
      return {
        success: false,
        error: 'Banco de dados não encontrado'
      }
    }

    // Cria backup usando comando VACUUM INTO (mais seguro)
    await new Promise((resolve, reject) => {
      db.run(`VACUUM INTO '${backupPath.replace(/'/g, "''")}'`, (err) => {
        if (err) {
          reject(err)
        } else {
          resolve()
        }
      })
    })

    // Obtém tamanho do arquivo
    const stats = await fs.stat(backupPath)
    const executionTime = Date.now() - startTime

    logger.info(`✓ Backup criado: ${filename} (${formatBytes(stats.size)}) em ${executionTime}ms`)

    // Rotaciona backups antigos
    await rotateBackups()

    return {
      success: true,
      path: backupPath,
      size: stats.size,
      executionTime,
      filename // Added filename to the return object as per user's edit
    }
  } catch (error) {
    logger.error('❌ Erro ao criar backup:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Lista todos os backups disponíveis
 *
 * @returns {Promise<Array<{filename: string, path: string, size: number, created: Date}>>}
 */
export async function listBackups() {
  try {
    const files = await fs.readdir(BACKUP_CONFIG.backupDir)

    const backups = []

    for (const file of files) {
      if (
        file.startsWith(BACKUP_CONFIG.backupPrefix) &&
        file.endsWith(BACKUP_CONFIG.backupExtension)
      ) {
        const filePath = path.join(BACKUP_CONFIG.backupDir, file)
        const stats = await fs.stat(filePath)

        backups.push({
          filename: file,
          path: filePath,
          size: stats.size,
          created: stats.birthtime
        })
      }
    }

    // Ordena por data (mais recente primeiro)
    backups.sort((a, b) => b.created - a.created)

    return backups
  } catch (error) {
    logger.error('Erro ao listar backups:', error)
    return []
  }
}

/**
 * Rotaciona backups antigos (mantém apenas maxBackups mais recentes)
 *
 * @returns {Promise<{deleted: number}>}
 */
export async function rotateBackups() {
  try {
    const backups = await listBackups()

    if (backups.length <= BACKUP_CONFIG.maxBackups) {
      return { deleted: 0 }
    }

    // Mantém apenas os N mais recentes
    const toDelete = backups.slice(BACKUP_CONFIG.maxBackups)

    let deleted = 0

    for (const backup of toDelete) {
      try {
        await fs.unlink(backup.path)
        logger.info(`🗑️ Backup antigo removido: ${backup.filename}`)
        deleted++
      } catch (error) {
        logger.error(`Erro ao deletar backup ${backup.filename}:`, error)
      }
    }

    return { deleted }
  } catch (error) {
    logger.error('Erro ao rotacionar backups:', error)
    return { deleted: 0 }
  }
}

/**
 * Restaura backup
 *
 * ATENÇÃO: Esta operação substitui o banco atual!
 *
 * @param {string} backupPath - Caminho do backup a restaurar
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function restoreBackup(backupPath) {
  try {
    // Verifica se arquivo de backup existe
    try {
      await fs.access(backupPath)
    } catch {
      return {
        success: false,
        error: 'Arquivo de backup não encontrado'
      }
    }

    // Fecha conexão atual
    await closeDatabase()

    const dbPath = path.join(app.getPath('userData'), 'diario.db')

    // Cria backup do banco atual antes de sobrescrever
    const safetyBackupResult = await createBackup('safety_before_restore') // Call createBackup for safety backup
    if (safetyBackupResult.success) {
      logger.info(`✓ Backup de segurança criado: ${path.basename(safetyBackupResult.path)}`)
    } else {
      logger.warn(
        `⚠️ Não foi possível criar backup de segurança antes da restauração: ${safetyBackupResult.error}`
      )
    }

    // Substitui banco atual pelo backup
    await fs.copyFile(backupPath, dbPath)

    logger.info(`✓ Backup restaurado com sucesso: ${path.basename(backupPath)}`)
    logger.warn('⚠️ IMPORTANTE: Reinicie a aplicação para aplicar as mudanças')

    return {
      success: true,
      message: 'Backup restaurado. Reinicie a aplicação.' // Added message as per user's edit
    }
  } catch (error) {
    logger.error('❌ Erro ao restaurar backup:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Verifica integridade de um backup
 *
 * @param {string} backupPath - Caminho do backup
 * @returns {Promise<{valid: boolean, error?: string}>}
 */
export async function verifyBackupIntegrity(backupPath) {
  try {
    // Verifica se arquivo existe
    await fs.access(backupPath)

    // Tenta abrir o backup como SQLite
    const sqlite3 = await import('sqlite3')
    const testDb = new sqlite3.default.Database(
      backupPath,
      sqlite3.default.OPEN_READONLY,
      (err) => {
        if (err) {
          throw new Error('Arquivo não é um banco SQLite válido')
        }
      }
    )

    // Executa query de teste
    await new Promise((resolve, reject) => {
      testDb.get('PRAGMA integrity_check', (err, row) => {
        testDb.close()

        if (err) {
          reject(err)
        } else if (row && row.integrity_check !== 'ok') {
          reject(new Error('Falha na verificação de integridade'))
        } else {
          resolve()
        }
      })
    })

    return { valid: true }
  } catch (error) {
    return {
      valid: false,
      error: error.message
    }
  }
}

/**
 * Obtém estatísticas do sistema de backup
 *
 * @returns {Promise<{totalBackups: number, totalSize: number, oldestBackup: Date, newestBackup: Date}>}
 */
export async function getBackupStats() {
  try {
    const backups = await listBackups()

    if (backups.length === 0) {
      return {
        totalBackups: 0,
        totalSize: 0,
        oldestBackup: null,
        newestBackup: null
      }
    }

    const totalSize = backups.reduce((sum, b) => sum + b.size, 0)

    return {
      totalBackups: backups.length,
      totalSize,
      oldestBackup: backups[backups.length - 1].created,
      newestBackup: backups[0].created
    }
  } catch (error) {
    logger.error('Erro ao obter estatísticas de backup:', error)
    return {
      totalBackups: 0,
      totalSize: 0,
      oldestBackup: null,
      newestBackup: null
    }
  }
}

/**
 * Agenda backup automático periódico
 *
 * @returns {NodeJS.Timeout} Referência do timer
 */
export function scheduleAutoBackup() {
  logger.info(
    `📅 Backup automático agendado (a cada ${BACKUP_CONFIG.autoBackupInterval / (60 * 60 * 1000)}h)`
  )

  // Executa primeiro backup imediatamente
  createBackup().then((result) => {
    if (result.success) {
      logger.info('✓ Backup inicial automático criado')
    }
  })

  // Agenda backups periódicos
  const timer = setInterval(async () => {
    logger.info('⏰ Executando backup automático agendado...')
    const result = await createBackup()
    if (result.success) {
      logger.info('✓ Backup automático concluído')
    } else {
      logger.error('❌ Falha no backup automático:', result.error)
    }
  }, BACKUP_CONFIG.autoBackupInterval)

  return timer
}

/**
 * Formata bytes em formato legível
 *
 * @param {number} bytes - Tamanho em bytes
 * @returns {string} Tamanho formatado (ex: "2.5 MB")
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Exporta configurações para uso externo
 */
export { BACKUP_CONFIG }
