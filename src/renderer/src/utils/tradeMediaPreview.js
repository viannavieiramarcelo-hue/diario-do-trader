/**
 * URL exibível para preview de mídia (formulário e componentes).
 * Aceita apenas URLs já resolvidas: data:, blob: ou http(s).
 */

export function getMediaPreviewSrc(path) {
  if (!path) return null

  if (
    path.startsWith('data:') ||
    path.startsWith('blob:') ||
    path.startsWith('http://') ||
    path.startsWith('https://')
  ) {
    return path
  }

  return null
}

export function isResolvableMediaPreview(path) {
  return getMediaPreviewSrc(path) != null
}
