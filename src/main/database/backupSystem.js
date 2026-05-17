/**
 * Sistema de Backup Automático Aprimorado
 *
 * Gerencia backups do banco de dados SQLite e mídias com:
 * - Backups periódicos automáticos (8h) com mídias
 * - Local de backup customizável pelo usuário
 * - Rotação de backups antigos
 * - Exportação completa para ZIP
 * - Importação de backup ZIP
 * - Limpeza de base de dados
 *
 * @module database/backupSystem
 */

import fs from 'fs/promises'
import fsSync from 'fs'
import path from 'path'
import { app, dialog } from 'electron'
import db, {
  closeDatabase,
  reopenDatabase,
  dbPath as APP_DB_PATH,
  initializeDatabase
} from '../database.js'
import logger from '../logger.js'
import { PATHS } from '../mediaManager.js'
import { getPreference, setPreference } from './userPreferences.js'

/**
 * Configurações do sistema de backup
 */
const BACKUP_CONFIG = {
  // Máximo de backups a manter (rotação)
  maxBackups: 10,

  // Intervalo de backup automático (8 horas)
  autoBackupInterval: 8 * 60 * 60 * 1000,

  // Prefixo dos arquivos de backup
  backupPrefix: 'diario_backup_',

  // Extensão dos arquivos de banco
  backupExtension: '.db',

  // Getter para diretório padrão (chamado apenas em runtime)
  get defaultBackupDir() {
    return path.join(app.getPath('userData'), 'backups')
  }
}

/**
 * Obtém o diretório de backup (customizado ou padrão)
 *
 * @returns {Promise<string>} Caminho do diretório de backup
 */
export async function getBackupDirectory() {
  const customDir = await getPreference('backup_location')
  return customDir || BACKUP_CONFIG.defaultBackupDir
}

/**
 * Inicializa diretório de backups
 *
 * @returns {Promise<void>}
 */
export async function initializeBackupSystem() {
  try {
    const backupDir = await getBackupDirectory()
    if (!fsSync.existsSync(backupDir)) {
      fsSync.mkdirSync(backupDir, { recursive: true })
    }
    logger.info('✓ Sistema de backup inicializado:', { backupDir })
  } catch (error) {
    logger.error('❌ Erro ao inicializar sistema de backup:', error)
    throw error
  }
}

/**
 * Gera timestamp formatado para nomes de arquivo
 *
 * @returns {string} Timestamp (ex: 20251211_143000)
 */
function generateTimestamp() {
  const now = new Date()
  return now.toISOString().replace(/:/g, '').replace(/\..+/, '').replace('T', '_').slice(0, 15)
}

/**
 * Gera nome de arquivo de backup com timestamp
 *
 * @returns {string} Nome do arquivo (ex: diario_backup_20251118_161530.db)
 */
function generateBackupFilename() {
  return `${BACKUP_CONFIG.backupPrefix}${generateTimestamp()}${BACKUP_CONFIG.backupExtension}`
}

/**
 * Copia diretório recursivamente
 *
 * @param {string} src - Diretório de origem
 * @param {string} dest - Diretório de destino
 * @returns {Promise<void>}
 */
async function copyDirectory(src, dest) {
  await fs.mkdir(dest, { recursive: true })

  const entries = await fs.readdir(src, { withFileTypes: true })

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)

    if (entry.isDirectory()) {
      // Ignora pasta .trash
      if (entry.name === '.trash') continue
      await copyDirectory(srcPath, destPath)
    } else {
      await fs.copyFile(srcPath, destPath)
    }
  }
}

/**
 * Cria backup simples do banco de dados (legacy)
 *
 * @returns {Promise<{success: boolean, path?: string, size?: number, error?: string}>}
 */
export async function createBackup() {
  const startTime = Date.now()

  try {
    await initializeDatabase()

    const backupDir = await getBackupDirectory()

    // Garante que diretório existe
    if (!fsSync.existsSync(backupDir)) {
      fsSync.mkdirSync(backupDir, { recursive: true })
    }

    const filename = generateBackupFilename()
    const backupPath = path.join(backupDir, filename)

    // Note: APP_DB_PATH is a Proxy, need to convert to primitive string
    const dbPath = String(APP_DB_PATH)

    try {
      await fs.access(dbPath)
    } catch {
      return {
        success: false,
        error: 'Banco de dados não encontrado'
      }
    }

    // Delete existing file first to avoid SQLITE_ERROR
    try {
      await fs.unlink(backupPath)
    } catch {
      // Ignore if file doesn't exist
    }

    await new Promise((resolve, reject) => {
      db.run(`VACUUM INTO '${backupPath.replace(/'/g, "''")}'`, (err) => {
        if (err) reject(err)
        else resolve()
      })
    })

    const stats = await fs.stat(backupPath)
    const executionTime = Date.now() - startTime

    logger.info(`✓ Backup criado: ${filename} (${formatBytes(stats.size)}) em ${executionTime}ms`)

    await rotateBackups()

    return {
      success: true,
      path: backupPath,
      size: stats.size,
      executionTime,
      filename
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
 * Adiciona diretório recursivamente ao objeto JSZip
 *
 * @param {Object} zip - Instância JSZip
 * @param {string} dirPath - Caminho do diretório
 * @param {string} zipFolder - Pasta dentro do ZIP
 * @param {Function} filter - Função de filtro (retorna false para ignorar)
 * @returns {Promise<void>}
 */
async function addDirectoryToZip(zip, dirPath, zipFolder, filter = () => true) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true })

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name)
    const zipPath = zipFolder ? `${zipFolder}/${entry.name}` : entry.name

    // Aplica filtro
    if (!filter(entry.name, fullPath)) continue

    if (entry.isDirectory()) {
      await addDirectoryToZip(zip, fullPath, zipPath, filter)
    } else {
      const content = await fs.readFile(fullPath)
      zip.file(zipPath, content)
    }
  }
}

/**
 * Cria backup completo com banco de dados e mídias em formato ZIP
 * Implementa backup inteligente: pula se não houver mudanças desde o último
 *
 * @param {boolean} forceBackup - Força criação mesmo sem mudanças
 * @returns {Promise<{success: boolean, path?: string, skipped?: boolean, error?: string}>}
 */
export async function createFullBackup(forceBackup = false) {
  const startTime = Date.now()

  try {
    // Backup Inteligente: verifica se houve mudanças
    const { getDatabaseStateHash } = await import('../database.js')
    const currentHash = await getDatabaseStateHash()
    const lastHash = await getPreference('last_backup_hash')

    if (!forceBackup && currentHash && lastHash && currentHash === lastHash) {
      logger.info('⏭️ Backup ignorado: sem alterações desde o último backup')
      return {
        success: true,
        skipped: true,
        reason: 'no_changes'
      }
    }

    const backupDir = await getBackupDirectory()

    // Garante que diretório existe
    if (!fsSync.existsSync(backupDir)) {
      fsSync.mkdirSync(backupDir, { recursive: true })
    }

    const timestamp = generateTimestamp()
    const filename = `${BACKUP_CONFIG.backupPrefix}full_${timestamp}.zip`
    const zipPath = path.join(backupDir, filename)

    // Importa jszip para criar ZIP
    const JSZip = (await import('jszip')).default
    const zip = new JSZip()

    // 1. Cria backup do banco de dados em temp
    const tempDbPath = path.join(app.getPath('temp'), `diario_backup_${Date.now()}.db`)

    await new Promise((resolve, reject) => {
      db.run(`VACUUM INTO '${tempDbPath.replace(/'/g, "''")}'`, (err) => {
        if (err) reject(err)
        else resolve()
      })
    })

    // Adiciona banco ao ZIP
    const dbContent = await fs.readFile(tempDbPath)
    zip.file('diario.db', dbContent)

    // Limpa arquivo temp
    await fs.unlink(tempDbPath).catch(() => {})

    // 2. Adiciona pasta de mídias
    const mediaDir = PATHS.MEDIA_BASE_DIR
    if (fsSync.existsSync(mediaDir)) {
      await addDirectoryToZip(zip, mediaDir, 'media', (name) => !name.includes('.trash'))
    }

    // 3. Adiciona manifest
    const manifest = {
      version: app.getVersion(),
      created: new Date().toISOString(),
      type: 'auto',
      platform: process.platform
    }
    zip.file('manifest.json', JSON.stringify(manifest, null, 2))

    // Gera o ZIP e salva
    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    })
    await fs.writeFile(zipPath, zipBuffer)

    // Atualizar timestamp do último backup
    await setPreference('last_backup_time', Date.now())

    // Salvar hash de estado para backup inteligente
    if (currentHash) {
      await setPreference('last_backup_hash', currentHash)
    }

    const stats = await fs.stat(zipPath)
    const executionTime = Date.now() - startTime
    logger.info(
      `✓ Backup ZIP criado: ${filename} (${formatBytes(stats.size)}) em ${executionTime}ms`
    )

    // Rotacionar backups antigos
    await rotateFullBackups()

    return {
      success: true,
      path: zipPath,
      size: stats.size,
      executionTime,
      filename
    }
  } catch (error) {
    logger.error('❌ Erro ao criar backup completo:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Lista todos os backups disponíveis
 *
 * @returns {Promise<Array<{filename: string, path: string, size: number, created: Date, type: string}>>}
 */
export async function listBackups() {
  try {
    const backupDir = await getBackupDirectory()

    if (!fsSync.existsSync(backupDir)) {
      return []
    }

    const entries = await fs.readdir(backupDir, { withFileTypes: true })
    const backups = []

    for (const entry of entries) {
      if (!entry.name.startsWith(BACKUP_CONFIG.backupPrefix)) continue

      const fullPath = path.join(backupDir, entry.name)
      const stats = await fs.stat(fullPath)

      if (entry.isDirectory()) {
        // Backup completo antigo (pasta) - legacy support
        backups.push({
          filename: entry.name,
          path: fullPath,
          size: await getDirectorySize(fullPath),
          created: stats.birthtime,
          type: 'full',
          isLegacy: true
        })
      } else if (entry.name.endsWith('.zip')) {
        // Backup completo (ZIP) - novo formato
        backups.push({
          filename: entry.name,
          path: fullPath,
          size: stats.size,
          created: stats.birthtime,
          type: 'full'
        })
      } else if (entry.name.endsWith(BACKUP_CONFIG.backupExtension)) {
        // Backup simples (.db)
        backups.push({
          filename: entry.name,
          path: fullPath,
          size: stats.size,
          created: stats.birthtime,
          type: 'simple'
        })
      }
    }

    backups.sort((a, b) => b.created - a.created)
    return backups
  } catch (error) {
    logger.error('Erro ao listar backups:', error)
    return []
  }
}

/**
 * Calcula tamanho total de um diretório
 *
 * @param {string} dirPath - Caminho do diretório
 * @returns {Promise<number>} Tamanho em bytes
 */
async function getDirectorySize(dirPath) {
  let totalSize = 0

  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true })

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name)

      if (entry.isDirectory()) {
        totalSize += await getDirectorySize(fullPath)
      } else {
        const stats = await fs.stat(fullPath)
        totalSize += stats.size
      }
    }
  } catch {
    // Ignora erros
  }

  return totalSize
}

/**
 * Remove diretório recursivamente
 *
 * @param {string} dirPath - Caminho do diretório
 * @returns {Promise<void>}
 */
async function removeDirectory(dirPath) {
  try {
    await fs.rm(dirPath, { recursive: true, force: true })
  } catch (error) {
    logger.error(`Erro ao remover diretório ${dirPath}:`, error)
  }
}

/**
 * Rotaciona backups simples (.db) antigos
 *
 * @returns {Promise<{deleted: number}>}
 */
export async function rotateBackups() {
  try {
    const allBackups = await listBackups()
    const simpleBackups = allBackups.filter((b) => b.type === 'simple')

    if (simpleBackups.length <= BACKUP_CONFIG.maxBackups) {
      return { deleted: 0 }
    }

    const toDelete = simpleBackups.slice(BACKUP_CONFIG.maxBackups)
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
 * Rotaciona backups completos (ZIP e pastas legadas) antigos
 *
 * @returns {Promise<{deleted: number}>}
 */
async function rotateFullBackups() {
  try {
    const allBackups = await listBackups()
    const fullBackups = allBackups.filter((b) => b.type === 'full')

    if (fullBackups.length <= BACKUP_CONFIG.maxBackups) {
      return { deleted: 0 }
    }

    const toDelete = fullBackups.slice(BACKUP_CONFIG.maxBackups)
    let deleted = 0

    for (const backup of toDelete) {
      try {
        if (backup.isLegacy) {
          // Legacy folder backup
          await removeDirectory(backup.path)
        } else {
          // ZIP file backup
          await fs.unlink(backup.path)
        }
        logger.info(`🗑️ Backup completo antigo removido: ${backup.filename}`)
        deleted++
      } catch (error) {
        logger.error(`Erro ao deletar backup ${backup.filename}:`, error)
      }
    }

    return { deleted }
  } catch (error) {
    logger.error('Erro ao rotacionar backups completos:', error)
    return { deleted: 0 }
  }
}

/**
 * Restaura backup
 *
 * @param {string} backupPath - Caminho do backup a restaurar
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function restoreBackup(backupPath) {
  try {
    try {
      await fs.access(backupPath)
    } catch {
      return {
        success: false,
        error: 'Arquivo de backup não encontrado'
      }
    }

    await closeDatabase()

    // Note: APP_DB_PATH is a Proxy, need to convert to primitive string
    const dbPath = String(APP_DB_PATH)

    // Cria backup de segurança
    const safetyBackupResult = await createBackup()
    if (safetyBackupResult.success) {
      logger.info(`✓ Backup de segurança criado: ${path.basename(safetyBackupResult.path)}`)
    }

    await fs.copyFile(backupPath, dbPath)

    // Reabre o banco de dados para uso imediato
    await reopenDatabase()

    logger.info(`✓ Backup restaurado com sucesso: ${path.basename(backupPath)}`)

    return {
      success: true,
      message: 'Backup restaurado. Reinicie a aplicação.'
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
 * Exporta backup completo para arquivo ZIP
 *
 * @returns {Promise<{success: boolean, path?: string, canceled?: boolean, error?: string}>}
 */
export async function exportFullBackup() {
  try {
    const result = await dialog.showSaveDialog({
      title: 'Exportar Backup Completo',
      defaultPath: `diario_backup_${generateTimestamp()}.zip`,
      filters: [{ name: 'Arquivo ZIP', extensions: ['zip'] }]
    })

    if (result.canceled) {
      return { success: false, canceled: true }
    }

    // Importa jszip para criar ZIP
    const JSZip = (await import('jszip')).default
    const zip = new JSZip()

    // Adiciona banco de dados
    // Note: APP_DB_PATH is a Proxy, need to convert to primitive string
    const dbPath = String(APP_DB_PATH)
    const dbContent = await fs.readFile(dbPath)
    zip.file('diario.db', dbContent)

    // Adiciona pasta de mídias
    const mediaDir = PATHS.MEDIA_BASE_DIR
    if (fsSync.existsSync(mediaDir)) {
      await addDirectoryToZip(zip, mediaDir, 'media', (name) => !name.includes('.trash'))
    }

    // Adiciona manifest
    const manifest = {
      version: app.getVersion(),
      created: new Date().toISOString(),
      type: 'export',
      platform: process.platform
    }
    zip.file('manifest.json', JSON.stringify(manifest, null, 2))

    // Gera o ZIP e salva
    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 }
    })
    await fs.writeFile(result.filePath, zipBuffer)

    const stats = await fs.stat(result.filePath)
    logger.info(`✓ Backup exportado: ${result.filePath} (${formatBytes(stats.size)})`)

    return {
      success: true,
      path: result.filePath,
      size: stats.size
    }
  } catch (error) {
    logger.error('❌ Erro ao exportar backup:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Importa backup completo de arquivo ZIP
 *
 * @returns {Promise<{success: boolean, canceled?: boolean, error?: string}>}
 */
export async function importFullBackup() {
  try {
    const result = await dialog.showOpenDialog({
      title: 'Importar Backup',
      filters: [{ name: 'Arquivo ZIP', extensions: ['zip'] }],
      properties: ['openFile']
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, canceled: true }
    }

    const zipPath = result.filePaths[0]
    const extractZip = (await import('extract-zip')).default

    // Pasta temporária para extração
    const tempDir = path.join(app.getPath('temp'), `backup_import_${Date.now()}`)

    await extractZip(zipPath, { dir: tempDir })

    // Detecta estrutura (raiz ou subpasta)
    let sourceDir = tempDir
    const manifestPath = path.join(sourceDir, 'manifest.json')

    try {
      await fs.access(manifestPath)
    } catch {
      // Manifest não encontrado na raiz, verifica se há uma subpasta única
      const files = await fs.readdir(tempDir)
      const visibleFiles = files.filter((f) => !f.startsWith('.') && f !== '__MACOSX')

      if (visibleFiles.length === 1) {
        const subPath = path.join(tempDir, visibleFiles[0])
        const stat = await fs.stat(subPath)
        if (stat.isDirectory()) {
          sourceDir = subPath
          try {
            await fs.access(path.join(sourceDir, 'manifest.json'))
          } catch {
            await removeDirectory(tempDir)
            return {
              success: false,
              error: 'Arquivo de backup inválido: manifest.json não encontrado na subpasta'
            }
          }
        } else {
          await removeDirectory(tempDir)
          return {
            success: false,
            error: 'Arquivo de backup inválido: manifest.json não encontrado'
          }
        }
      } else {
        await removeDirectory(tempDir)
        return {
          success: false,
          error: 'Arquivo de backup inválido: manifest.json não encontrado'
        }
      }
    }

    // Cria backup de segurança
    const safetyBackupResult = await createFullBackup()
    if (safetyBackupResult.success) {
      logger.info(`✓ Backup de segurança criado antes da importação`)
    }

    // Fecha conexão do banco
    await closeDatabase()

    // Substitui banco de dados
    // Note: APP_DB_PATH is a Proxy, need to convert to primitive string
    const dbPath = String(APP_DB_PATH)
    let importDbPath = path.join(sourceDir, 'diario.db')

    // Log contents for debugging
    try {
      const sourceDirContents = await fs.readdir(sourceDir)
      logger.info(`Conteúdo do sourceDir (${sourceDir}): ${sourceDirContents.join(', ')}`)
    } catch (e) {
      logger.warn(`Não foi possível listar sourceDir: ${e.message}`)
    }

    try {
      await fs.access(importDbPath)
    } catch {
      // Tenta procurar em outras localizações comuns
      const alternativePaths = [
        path.join(tempDir, 'diario.db'),
        path.join(sourceDir, 'database', 'diario.db'),
        path.join(tempDir, 'database', 'diario.db')
      ]

      let found = false
      for (const altPath of alternativePaths) {
        try {
          await fs.access(altPath)
          importDbPath = altPath
          found = true
          logger.info(`diario.db encontrado em: ${altPath}`)
          break
        } catch {
          // Continua procurando
        }
      }

      if (!found) {
        logger.error(`diario.db não encontrado em nenhuma localização. sourceDir: ${sourceDir}`)
        await removeDirectory(tempDir)
        return {
          success: false,
          error:
            'Arquivo de backup inválido: diario.db não encontrado. Verifique se o arquivo ZIP contém diario.db na raiz.'
        }
      }
    }

    try {
      await fs.copyFile(importDbPath, dbPath)
      logger.info(`✓ diario.db copiado de ${importDbPath}`)
    } catch (copyError) {
      logger.error(`Erro ao copiar diario.db: ${copyError.message}`)
      await removeDirectory(tempDir)
      return {
        success: false,
        error: `Erro ao copiar banco de dados: ${copyError.message}`
      }
    }

    // Substitui pasta de mídias
    const importMediaPath = path.join(sourceDir, 'media')
    try {
      await fs.access(importMediaPath)
      // Remove mídia atual e copia a do backup
      await removeDirectory(PATHS.MEDIA_BASE_DIR)
      await copyDirectory(importMediaPath, PATHS.MEDIA_BASE_DIR)
    } catch {
      // Sem mídia no backup, mantém a existente
      logger.info('Backup não contém mídias')
    }

    // Limpa pasta temporária
    await removeDirectory(tempDir)

    // Reabre o banco de dados para uso imediato
    await reopenDatabase()

    logger.info(`✓ Backup importado com sucesso: ${path.basename(zipPath)}`)

    return {
      success: true,
      message: 'Backup importado. Reinicie a aplicação.'
    }
  } catch (error) {
    logger.error('❌ Erro ao importar backup:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Limpa a base de dados (remove todos os registros)
 *
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function clearDatabase() {
  try {
    await initializeDatabase()

    // Cria backup de segurança antes de limpar
    const safetyBackupResult = await createFullBackup()
    if (safetyBackupResult.success) {
      logger.info(`✓ Backup de segurança criado antes da limpeza`)
    }

    // Limpa tabela de trades
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM trades', (err) => {
        if (err) reject(err)
        else resolve()
      })
    })

    // Limpa tabela de pagamentos DARF
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM darf_payments', (err) => {
        if (err) reject(err)
        else resolve()
      })
    })

    // Compacta banco
    await new Promise((resolve, reject) => {
      db.run('VACUUM', (err) => {
        if (err) reject(err)
        else resolve()
      })
    })

    logger.info('✓ Base de dados limpa com sucesso')

    return {
      success: true,
      message: 'Base de dados limpa. O backup foi criado automaticamente.',
      backupPath: safetyBackupResult.path || null
    }
  } catch (error) {
    logger.error('❌ Erro ao limpar base de dados:', error)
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
    await fs.access(backupPath)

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
  const hours = BACKUP_CONFIG.autoBackupInterval / (60 * 60 * 1000)
  logger.info(`📅 Backup automático agendado (a cada ${hours}h)`)

  // Executa primeiro backup completo imediatamente
  createFullBackup().then((result) => {
    if (result.success) {
      logger.info('✓ Backup inicial automático criado')
    }
  })

  // Agenda backups periódicos
  const timer = setInterval(async () => {
    logger.info('⏰ Executando backup automático agendado...')
    const result = await createFullBackup()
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
