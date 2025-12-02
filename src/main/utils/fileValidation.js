/**
 * Validação de Arquivos com Magic Numbers (MIME Type Real)
 *
 * Valida tipo de arquivo lendo os primeiros bytes (assinatura),
 * não confiando apenas na extensão.
 */

import fs from 'fs'
import { fileTypeFromBuffer } from 'file-type'
import logger from '../logger.js'

/**
 * Magic numbers (assinaturas) de tipos de arquivo suportados
 * Formato: [offset, bytes_esperados, descrição]
 */
const MAGIC_NUMBERS = {
  // Imagens
  'image/jpeg': [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }],
  'image/png': [{ offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
  'image/gif': [
    { offset: 0, bytes: [0x47, 0x49, 0x46, 0x38] } // GIF8
  ],
  'image/webp': [
    { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] } // WEBP
  ],

  // Vídeos
  'video/mp4': [
    { offset: 4, bytes: [0x66, 0x74, 0x79, 0x70] } // ftyp
  ],
  'video/webm': [{ offset: 0, bytes: [0x1a, 0x45, 0xdf, 0xa3] }],
  'video/quicktime': [
    { offset: 4, bytes: [0x66, 0x74, 0x79, 0x70, 0x71, 0x74] } // ftypqt
  ]
}

/**
 * Lê os primeiros bytes de um arquivo
 *
 * @param {string} filePath - Caminho do arquivo
 * @param {number} length - Número de bytes a ler
 * @returns {Promise<Buffer>} Buffer com os bytes lidos
 */
async function readFileHead(filePath, length = 16) {
  return new Promise((resolve, reject) => {
    const stream = fs.createReadStream(filePath, { start: 0, end: length - 1 })
    const chunks = []

    stream.on('data', (chunk) => chunks.push(chunk))
    stream.on('end', () => resolve(Buffer.concat(chunks)))
    stream.on('error', reject)
  })
}

/**
 * Verifica se um array de bytes corresponde a uma assinatura
 *
 * @param {Buffer} buffer - Buffer do arquivo
 * @param {number} offset - Posição inicial
 * @param {number[]} expectedBytes - Bytes esperados
 * @returns {boolean} true se corresponder
 */
function matchesSignature(buffer, offset, expectedBytes) {
  if (buffer.length < offset + expectedBytes.length) return false

  for (let i = 0; i < expectedBytes.length; i++) {
    if (buffer[offset + i] !== expectedBytes[i]) return false
  }

  return true
}

/**
 * Detecta o MIME type real de um arquivo
 *
 * @param {string} filePath - Caminho do arquivo
 * @returns {Promise<string|null>} MIME type detectado ou null
 *
 * @example
 * const mimeType = await detectMimeType('/path/to/image.jpg')
 * console.log(mimeType) // 'image/jpeg'
 */
export async function detectMimeType(filePath) {
  try {
    const buffer = await readFileHead(filePath, 16)

    // Attempt to detect using custom magic numbers first
    for (const [mimeType, signatures] of Object.entries(MAGIC_NUMBERS)) {
      for (const { offset, bytes } of signatures) {
        if (matchesSignature(buffer, offset, bytes)) {
          return mimeType
        }
      }
    }

    // Fallback to file-type library if custom detection fails
    const detected = await fileTypeFromBuffer(buffer)
    return detected ? detected.mime : null
  } catch (error) {
    logger.error('Erro ao detectar MIME type:', error)
    return null
  }
}

/**
 * Valida se um arquivo é do tipo esperado
 *
 * @param {string} filePath - Caminho do arquivo
 * @param {string[]} allowedTypes - MIME types permitidos
 * @returns {Promise<{valid: boolean, detectedType: string|null, message: string}>}
 *
 * @example
 * const result = await validateFileType('/path/to/file.jpg', ['image/jpeg', 'image/png'])
 * if (result.valid) {
 *   console.log('Arquivo válido:', result.detectedType)
 * } else {
 *   console.error('Arquivo inválido:', result.message)
 * }
 */
export async function validateFileType(filePath, allowedTypes) {
  const detectedType = await detectMimeType(filePath)

  if (!detectedType) {
    return {
      valid: false,
      detectedType: null,
      message: 'Não foi possível detectar o tipo do arquivo'
    }
  }

  if (!allowedTypes.includes(detectedType)) {
    return {
      valid: false,
      detectedType,
      message: `Tipo de arquivo não permitido: ${detectedType}`
    }
  }

  return {
    valid: true,
    detectedType,
    message: 'Arquivo válido'
  }
}

/**
 * Tipos MIME permitidos para imagens
 */
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

/**
 * Tipos MIME permitidos para vídeos
 */
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

/**
 * Obtém extensão do arquivo a partir do MIME type
 *
 * @param {string} mimeType - MIME type
 * @returns {string} Extensão (ex: '.jpg')
 */
export function getExtensionFromMimeType(mimeType) {
  const extensions = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/quicktime': '.mov'
  }

  return extensions[mimeType] || ''
}
