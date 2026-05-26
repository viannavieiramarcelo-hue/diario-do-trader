/**
 * Utilitários para ingestão de mídia (paste, drag-and-drop) — apenas imagens.
 */

import { ACCEPTED_IMAGE_TYPES } from './constants'

/**
 * Classifica um File no campo correspondente do form.
 * @returns {'path_imagem'|null}
 */
export const classifyMediaFile = (file) => {
  if (!file) return null
  if (ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'path_imagem'
  return null
}

/**
 * Adapta um File real para o shape esperado por handleFile (e.target.files)
 * e dispara para o pipeline do form. Retorna `true` se o arquivo foi aceito.
 */
export const dispatchMediaFile = (file, handleFile) => {
  const field = classifyMediaFile(file)
  if (!field) return false
  handleFile({ target: { files: [file] } }, field)
  return true
}
