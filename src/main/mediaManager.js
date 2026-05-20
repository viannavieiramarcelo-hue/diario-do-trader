/**
 * Gerenciador de Mídia - Armazenamento em Filesystem
 *
 * Responsável por salvar, carregar e gerenciar arquivos de mídia
 * (imagens e vídeos) no filesystem ao invés do banco de dados.
 * Usa diretórios separados para desenvolvimento e produção.
 *
 * REFACTORED: Uses lazy initialization to avoid calling app.getPath()
 * at module load time (which crashes on Electron 38 + Node 22)
 */

import { app } from 'electron'
import fs from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import logger from './logger.js'
import {
  validateFileType,
  ALLOWED_IMAGE_TYPES,
  ALLOWED_VIDEO_TYPES,
  getExtensionFromMimeType
} from './utils/fileValidation.js'

export const LOCAL_MEDIA_SCHEME = 'local-media'

/**
 * Converte path relativo do banco em URL para o renderer (protocolo local-media://).
 */
export function toLocalMediaUrl(relativePath) {
  if (!relativePath || typeof relativePath !== 'string') return null
  if (relativePath.startsWith('data:')) return relativePath
  if (relativePath.startsWith(`${LOCAL_MEDIA_SCHEME}://`)) return relativePath
  const normalized = relativePath.replace(/\\/g, '/')
  return `${LOCAL_MEDIA_SCHEME}://${normalized}`
}

/**
 * Extrai path relativo a partir de data URL, local-media URL ou path cru.
 */
export function normalizeMediaPathForDb(value) {
  if (!value || typeof value !== 'string') return null
  if (value.startsWith('data:')) return value
  if (value.startsWith(`${LOCAL_MEDIA_SCHEME}://`)) {
    return value.replace(`${LOCAL_MEDIA_SCHEME}://`, '').replace(/\\/g, '/')
  }
  return value.replace(/\\/g, '/')
}

/**
 * Lazy-initialized paths cache
 */
let _cachedPaths = null

function getPaths() {
  if (_cachedPaths === null) {
    const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged
    const MEDIA_FOLDER = isDev ? 'media_dev' : 'media'
    const MEDIA_BASE_DIR = path.join(app.getPath('userData'), MEDIA_FOLDER)

    _cachedPaths = {
      MEDIA_BASE_DIR,
      IMAGES_DIR: path.join(MEDIA_BASE_DIR, 'images'),
      VIDEOS_DIR: path.join(MEDIA_BASE_DIR, 'videos'),
      TRASH_DIR: path.join(MEDIA_BASE_DIR, '.trash')
    }
  }
  return _cachedPaths
}

/**
 * Export paths as a proxy for backward compatibility
 * Paths are only resolved when accessed (after app is ready)
 */
export const PATHS = new Proxy(
  {},
  {
    get: (target, prop) => {
      const paths = getPaths()
      return paths[prop]
    }
  }
)

/**
 * Inicializa estrutura de pastas
 *
 * @returns {Promise<void>}
 */
export async function initializeMediaDirectories() {
  try {
    const { IMAGES_DIR, VIDEOS_DIR, TRASH_DIR, MEDIA_BASE_DIR } = getPaths()
    await fs.mkdir(IMAGES_DIR, { recursive: true })
    await fs.mkdir(VIDEOS_DIR, { recursive: true })
    await fs.mkdir(TRASH_DIR, { recursive: true })
    logger.info('Diretórios de mídia inicializados:', MEDIA_BASE_DIR)
  } catch (error) {
    logger.error('Erro ao criar diretórios de mídia:', error)
    throw error
  }
}

/**
 * Salva arquivo de mídia (imagem ou vídeo) no filesystem
 *
 * @param {string} base64Data - Dados em Base64 (com ou sem prefixo data:)
 * @param {string} type - Tipo de mídia ('image' ou 'video')
 * @returns {Promise<{success: boolean, path?: string, error?: string}>}
 */
export async function saveMediaFile(base64Data, type) {
  try {
    const { IMAGES_DIR, VIDEOS_DIR, MEDIA_BASE_DIR } = getPaths()

    // Remove prefixo data: se existir
    const base64Clean = base64Data.replace(/^data:[^;]+;base64,/, '')

    // Converte Base64 para Buffer
    const buffer = Buffer.from(base64Clean, 'base64')

    // Cria arquivo temporário para validação
    const tempPath = path.join(app.getPath('temp'), `temp_${uuidv4()}`)
    await fs.writeFile(tempPath, buffer)

    // Valida tipo de arquivo com magic numbers
    const allowedTypes = type === 'image' ? ALLOWED_IMAGE_TYPES : ALLOWED_VIDEO_TYPES
    const validation = await validateFileType(tempPath, allowedTypes)

    if (!validation.valid) {
      // Remove arquivo temporário e retorna erro
      await fs.unlink(tempPath)
      return {
        success: false,
        error: validation.message
      }
    }

    // Determina diretório de destino
    const targetDir = type === 'image' ? IMAGES_DIR : VIDEOS_DIR

    // Gera nome único com extensão correta
    const extension = getExtensionFromMimeType(validation.detectedType)
    const filename = `${uuidv4()}${extension}`
    const finalPath = path.join(targetDir, filename)

    // Move arquivo temporário para local final
    await fs.rename(tempPath, finalPath)

    // Retorna path relativo (para armazenar no banco)
    const relativePath = path.relative(MEDIA_BASE_DIR, finalPath)

    logger.info(`Mídia salva com sucesso: ${relativePath}`)

    return {
      success: true,
      path: relativePath // Ex: 'images/uuid.jpg'
    }
  } catch (error) {
    logger.error('Erro ao salvar mídia:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Carrega arquivo de mídia do filesystem
 *
 * @param {string} relativePath - Caminho relativo (ex: 'images/uuid.jpg')
 * @returns {Promise<{success: boolean, data?: string, error?: string}>}
 */
export async function loadMediaFile(relativePath) {
  try {
    if (!relativePath) {
      return { success: false, error: 'Path não fornecido' }
    }

    const { MEDIA_BASE_DIR } = getPaths()
    const fullPath = path.join(MEDIA_BASE_DIR, relativePath)

    // Verifica se arquivo existe
    try {
      await fs.access(fullPath)
    } catch {
      return { success: false, error: 'Arquivo não encontrado' }
    }

    // Lê arquivo e converte para Base64
    const buffer = await fs.readFile(fullPath)
    const base64 = buffer.toString('base64')

    // Detecta MIME type
    const { detectMimeType } = await import('./utils/fileValidation.js')
    const mimeType = await detectMimeType(fullPath)

    // Adiciona prefixo data: para compatibilidade
    const dataUrl = `data:${mimeType || 'application/octet-stream'};base64,${base64}`

    return {
      success: true,
      data: dataUrl
    }
  } catch (error) {
    logger.error('Erro ao carregar mídia:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * Marca arquivo para exclusão (move para .trash)
 *
 * @param {string} relativePath - Caminho relativo
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function markFileForDeletion(relativePath) {
  try {
    if (!relativePath) return { success: true }

    const { MEDIA_BASE_DIR, TRASH_DIR } = getPaths()
    const fullPath = path.join(MEDIA_BASE_DIR, relativePath)

    // Verifica se arquivo existe
    try {
      await fs.access(fullPath)
    } catch {
      // Arquivo já não existe, tudo bem
      return { success: true }
    }

    // Move para .trash com timestamp
    const filename = path.basename(relativePath)
    const trashPath = path.join(TRASH_DIR, `${Date.now()}_${filename}`)
    await fs.rename(fullPath, trashPath)

    logger.info(`Arquivo marcado para exclusão: ${relativePath}`)

    return { success: true }
  } catch (error) {
    logger.error('Erro ao marcar arquivo para exclusão:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Garbage Collector - Remove arquivos da lixeira com mais de 7 dias
 *
 * @returns {Promise<{deleted: number, errors: number}>}
 */
export async function runGarbageCollector() {
  try {
    const { TRASH_DIR } = getPaths()
    const files = await fs.readdir(TRASH_DIR)
    const now = Date.now()
    const maxAge = 7 * 24 * 60 * 60 * 1000 // 7 dias em ms

    let deleted = 0
    let errors = 0

    for (const file of files) {
      try {
        // Extrai timestamp do nome do arquivo
        const timestamp = parseInt(file.split('_')[0])

        if (!isNaN(timestamp) && now - timestamp > maxAge) {
          const filePath = path.join(TRASH_DIR, file)
          await fs.unlink(filePath)
          deleted++
          logger.info(`GC: Arquivo deletado - ${file}`)
        }
      } catch (error) {
        logger.error(`GC: Erro ao deletar ${file}:`, error)
        errors++
      }
    }

    logger.info(`Garbage Collector: ${deleted} arquivos deletados, ${errors} erros`)

    return { deleted, errors }
  } catch (error) {
    logger.error('Erro no Garbage Collector:', error)
    return { deleted: 0, errors: 0 }
  }
}

/**
 * Obtém estatísticas de uso de mídia
 *
 * @returns {Promise<{images: number, videos: number, trash: number, totalSize: number}>}
 */
export async function getMediaStats() {
  try {
    const { IMAGES_DIR, VIDEOS_DIR, TRASH_DIR, MEDIA_BASE_DIR } = getPaths()

    const countFiles = async (dir) => {
      try {
        const files = await fs.readdir(dir)
        return files.length
      } catch {
        return 0
      }
    }

    const getDirSize = async (dir) => {
      try {
        const files = await fs.readdir(dir)
        let size = 0
        for (const file of files) {
          const filePath = path.join(dir, file)
          const stats = await fs.stat(filePath)
          size += stats.size
        }
        return size
      } catch {
        return 0
      }
    }

    const [images, videos, trash, totalSize] = await Promise.all([
      countFiles(IMAGES_DIR),
      countFiles(VIDEOS_DIR),
      countFiles(TRASH_DIR),
      getDirSize(MEDIA_BASE_DIR)
    ])

    return { images, videos, trash, totalSize }
  } catch (error) {
    console.error('Erro ao obter estatísticas:', error)
    return { images: 0, videos: 0, trash: 0, totalSize: 0 }
  }
}
