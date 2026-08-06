/**
 * Política de entrada por voz (transcrição ATLAS / BYOK Gemini).
 */

/** Limite de payload (áudio bruto) — base64 fica ~33% maior no JSON. */
export const ATLAS_VOICE_MAX_BYTES = 2 * 1024 * 1024

/** Duração máxima da gravação. */
export const ATLAS_VOICE_MAX_DURATION_MS = 3 * 60 * 1000

export const ATLAS_VOICE_ACCEPTED_MIME_TYPES = Object.freeze([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mp3'
])

/**
 * Normaliza MIME do MediaRecorder (pode vir com codecs=…).
 * @param {string|null|undefined} mimeType
 */
export function normalizeAudioMimeType(mimeType) {
  if (!mimeType || typeof mimeType !== 'string') return ''
  return mimeType.split(';')[0].trim().toLowerCase()
}

/**
 * @param {string|null|undefined} mimeType
 */
export function isAcceptedAudioMimeType(mimeType) {
  const normalized = normalizeAudioMimeType(mimeType)
  return ATLAS_VOICE_ACCEPTED_MIME_TYPES.includes(normalized)
}

/**
 * Escolhe o melhor MIME suportado pelo browser para MediaRecorder.
 * @returns {string|undefined}
 */
export function pickRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus'
  ]
  return candidates.find((type) => MediaRecorder.isTypeSupported(type))
}

/**
 * @param {Blob} blob
 * @param {string} [mimeType]
 * @returns {{ valid: boolean, error?: string, mimeType?: string }}
 */
export function validateAudioBlob(blob, mimeType) {
  if (!blob || !(blob instanceof Blob) || blob.size <= 0) {
    return { valid: false, error: 'Gravação vazia.' }
  }
  if (blob.size > ATLAS_VOICE_MAX_BYTES) {
    return {
      valid: false,
      error: `Áudio muito grande (máx. ${Math.round(ATLAS_VOICE_MAX_BYTES / (1024 * 1024))} MB). Grave um trecho mais curto.`
    }
  }
  const resolved = normalizeAudioMimeType(mimeType || blob.type)
  if (!isAcceptedAudioMimeType(resolved)) {
    return { valid: false, error: 'Formato de áudio não suportado neste navegador.' }
  }
  return { valid: true, mimeType: resolved }
}

/**
 * @param {Blob} blob
 * @returns {Promise<string>} base64 sem prefixo data:
 */
export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = String(reader.result || '')
      const comma = result.indexOf(',')
      if (comma < 0) {
        reject(new Error('Falha ao ler o áudio.'))
        return
      }
      resolve(result.slice(comma + 1))
    }
    reader.onerror = () => reject(new Error('Falha ao ler o áudio.'))
    reader.readAsDataURL(blob)
  })
}
