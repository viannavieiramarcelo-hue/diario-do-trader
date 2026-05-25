/**
 * Upload/leitura de mídia de trades no Supabase Storage (runtime web).
 * Bucket privado com RLS — leitura via signed URLs (TTL + cache em memória).
 */

import {
  TRADE_MEDIA_BUCKET,
  buildTradeImageStoragePath
} from '../lib/tradeMediaStorage'
import { assertSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './ipcResponse'

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp'])
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const SIGNED_URL_TTL_SEC = 60 * 60
const CACHE_REFRESH_BUFFER_MS = 60 * 1000

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp'
}

/** @type {Map<string, { url: string, expiresAt: number }>} */
const signedUrlCache = new Map()

export function isDataUrl(value) {
  return typeof value === 'string' && value.startsWith('data:')
}

export function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value)
}

export function isStorageObjectPath(value) {
  return typeof value === 'string' && value.length > 0 && !isDataUrl(value) && !isHttpUrl(value)
}

function parseDataUrl(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl)
  if (!match) {
    throw new Error('Formato de imagem inválido.')
  }

  const mime = match[1].toLowerCase()
  const base64 = match[2]
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }

  return { mime, bytes }
}

function mimeToExtension(mime) {
  return MIME_TO_EXT[mime] || 'jpg'
}

function getCachedSignedUrl(storagePath) {
  const cached = signedUrlCache.get(storagePath)
  if (!cached) return null
  if (cached.expiresAt <= Date.now()) {
    signedUrlCache.delete(storagePath)
    return null
  }
  return cached.url
}

function cacheSignedUrl(storagePath, url) {
  signedUrlCache.set(storagePath, {
    url,
    expiresAt: Date.now() + SIGNED_URL_TTL_SEC * 1000 - CACHE_REFRESH_BUFFER_MS
  })
}

export function clearSignedUrlCache() {
  signedUrlCache.clear()
}

export function invalidateSignedUrlForPath(storagePath) {
  if (!storagePath || typeof storagePath !== 'string') return
  signedUrlCache.delete(storagePath)
}

async function requireUserId() {
  assertSupabaseConfigured('Mídia')

  const {
    data: { user },
    error
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  return user.id
}

function mapStorageError(error, fallback) {
  if (!error) return fallback

  const msg = error.message || fallback

  if (/bucket not found/i.test(msg)) {
    return (
      'Bucket "trade-media" não existe no Supabase. ' +
      'No painel do projeto, abra SQL Editor e execute o arquivo ' +
      'supabase/migrations/20260525120600_storage_trade_media.sql (ou rode supabase db push).'
    )
  }

  return msg
}

/**
 * Converte valor persistido (path relativo, data: ou https) em URL exibível.
 */
export async function resolveStoredMediaToUrl(stored, { forceRefresh = false } = {}) {
  if (!stored) return null

  if (isDataUrl(stored) || isHttpUrl(stored)) {
    return stored
  }

  if (forceRefresh) {
    invalidateSignedUrlForPath(stored)
  }

  const cached = getCachedSignedUrl(stored)
  if (cached) return cached

  await requireUserId()

  const { data, error } = await supabase.storage
    .from(TRADE_MEDIA_BUCKET)
    .createSignedUrl(stored, SIGNED_URL_TTL_SEC)

  if (error) {
    throw new Error(mapStorageError(error, 'Falha ao gerar URL da mídia.'))
  }

  const url = data?.signedUrl ?? null
  if (url) {
    cacheSignedUrl(stored, url)
  }

  return url
}

/**
 * Gera signed URLs em lote (ex.: cards visíveis no diário).
 */
export async function createSignedUrlsForStoragePaths(storagePaths) {
  const uniquePaths = [...new Set(storagePaths.filter(isStorageObjectPath))]
  if (uniquePaths.length === 0) return new Map()

  const pending = uniquePaths.filter((path) => !getCachedSignedUrl(path))
  if (pending.length > 0) {
    await requireUserId()

    const { data, error } = await supabase.storage
      .from(TRADE_MEDIA_BUCKET)
      .createSignedUrls(pending, SIGNED_URL_TTL_SEC)

    if (error) {
      throw new Error(mapStorageError(error, 'Falha ao gerar URLs da mídia.'))
    }

    for (const item of data ?? []) {
      if (item.path && item.signedUrl) {
        cacheSignedUrl(item.path, item.signedUrl)
      }
    }
  }

  const result = new Map()
  for (const path of uniquePaths) {
    const url = getCachedSignedUrl(path)
    if (url) result.set(path, url)
  }

  return result
}

export async function uploadTradeImageDataUrl(userId, tradeId, dataUrl) {
  const { mime, bytes } = parseDataUrl(dataUrl)

  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    throw new Error('Tipo de imagem não suportado. Use JPEG, PNG, GIF ou WebP.')
  }

  if (bytes.length > MAX_IMAGE_BYTES) {
    throw new Error('Imagem excede o limite de 5 MB.')
  }

  const ext = mimeToExtension(mime)
  const filename = `image.${ext}`
  const storagePath = buildTradeImageStoragePath(userId, tradeId, filename)

  const { error } = await supabase.storage.from(TRADE_MEDIA_BUCKET).upload(storagePath, bytes, {
    contentType: mime,
    upsert: true
  })

  if (error) {
    throw new Error(mapStorageError(error, 'Falha ao enviar imagem.'))
  }

  signedUrlCache.delete(storagePath)
  return storagePath
}

export async function removeTradeMediaAtPath(storagePath) {
  if (!isStorageObjectPath(storagePath)) return

  const { error } = await supabase.storage.from(TRADE_MEDIA_BUCKET).remove([storagePath])
  if (error) {
    throw new Error(mapStorageError(error, 'Falha ao remover mídia antiga.'))
  }

  signedUrlCache.delete(storagePath)
}

/**
 * Resolve path_imagem para persistência (upload de data: URL quando necessário).
 * @returns {{ path: string|null, removeOld: string|null }}
 */
export async function resolveImagePathForSave({ incoming, existing, userId, tradeId }) {
  if (isDataUrl(incoming)) {
    const path = await uploadTradeImageDataUrl(userId, tradeId, incoming)
    const removeOld =
      existing && isStorageObjectPath(existing) && existing !== path ? existing : null
    return { path, removeOld }
  }

  if (incoming === '' || incoming === false) {
    return {
      path: null,
      removeOld: isStorageObjectPath(existing) ? existing : null
    }
  }

  if (typeof incoming === 'string' && incoming.length > 0) {
    if (isHttpUrl(incoming)) {
      return { path: existing ?? null, removeOld: null }
    }
    return { path: incoming, removeOld: null }
  }

  if ((incoming == null || incoming === undefined) && existing) {
    return { path: existing, removeOld: null }
  }

  return { path: null, removeOld: null }
}

export function resolveVideoPathForSave(incoming, existing) {
  if (isDataUrl(incoming)) {
    throw new Error('Upload de vídeo no web ainda não está disponível.')
  }

  if (incoming === '' || incoming === false) {
    return { path: null }
  }

  if (typeof incoming === 'string' && incoming.length > 0) {
    if (isHttpUrl(incoming)) {
      return { path: existing ?? null }
    }
    return { path: incoming }
  }

  if ((incoming == null || incoming === undefined) && existing) {
    return { path: existing }
  }

  return { path: null }
}

/**
 * Resolve URL de imagem a partir do trade (usa storage_path_imagem — sem query extra).
 */
export async function resolveTradeImageUrl(trade, options = {}) {
  if (!trade?.has_image) return null

  const stored = trade.storage_path_imagem
  if (stored) {
    return resolveStoredMediaToUrl(stored, options)
  }

  if (!trade.id) return null

  return loadTradeMediaFromDb(trade.id, 'image', options)
}

/**
 * Vídeo ainda não migrado para Storage web.
 */
export async function resolveTradeVideoUrl(trade, options = {}) {
  if (!trade?.has_video) return null

  const stored = trade.storage_path_video
  if (stored) {
    return resolveStoredMediaToUrl(stored, options)
  }

  if (!trade.id) return null

  return loadTradeMediaFromDb(trade.id, 'video', options)
}

async function loadTradeMediaFromDb(tradeId, type, options = {}) {
  const column = type === 'image' ? 'path_imagem' : 'path_video'

  const { data: trade, error } = await supabase
    .from('trades')
    .select(column)
    .eq('id', tradeId)
    .maybeSingle()

  if (error) {
    throw new Error(mapStorageError(error, 'Falha ao carregar mídia.'))
  }

  const stored = trade?.[column]
  if (!stored) return null

  return resolveStoredMediaToUrl(stored, options)
}

/** @deprecated Preferir mediaClient.resolveImageUrl / resolveTradeImageUrl */
export async function getTradeMedia(tradeId, type) {
  assertSupabaseConfigured('Mídia')

  if (!tradeId || !['image', 'video'].includes(type)) {
    throw new Error('Parâmetros inválidos.')
  }

  if (type === 'video') {
    return null
  }

  await requireUserId()
  return loadTradeMediaFromDb(tradeId, type)
}

async function runMediaAction(action) {
  try {
    const data = await action()
    return ok(data)
  } catch (err) {
    return fail(err?.message || 'Erro inesperado ao processar mídia.')
  }
}

export async function fetchTradeImageUrl(trade, options = {}) {
  return runMediaAction(() => resolveTradeImageUrl(trade, options))
}

export async function fetchTradeVideoUrl(trade, options = {}) {
  return runMediaAction(() => resolveTradeVideoUrl(trade, options))
}

/** @deprecated Preferir fetchTradeImageUrl */
export async function fetchTradeMedia(tradeId, type) {
  return runMediaAction(() => getTradeMedia(tradeId, type))
}

export const mediaService = {
  uploadTradeImageDataUrl,
  removeTradeMediaAtPath,
  resolveImagePathForSave,
  resolveVideoPathForSave,
  resolveStoredMediaToUrl,
  createSignedUrlsForStoragePaths,
  resolveTradeImageUrl,
  resolveTradeVideoUrl,
  getTradeMedia,
  fetchTradeImageUrl,
  fetchTradeVideoUrl,
  fetchTradeMedia,
  invalidateSignedUrlForPath,
  clearSignedUrlCache
}
