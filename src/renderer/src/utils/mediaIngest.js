/**
 * Utilitários para ingestão de mídia (paste, drag-and-drop) — roteia
 * arquivos para o pipeline do `handleFile` do TradeModal, mantendo a mesma
 * validação e progresso usados pelo input file nativo.
 */

import { ACCEPTED_IMAGE_TYPES, ACCEPTED_VIDEO_TYPES } from './constants'

/**
 * Classifica um File no campo correspondente do form.
 * @returns {'path_imagem'|'path_video'|null}
 */
export const classifyMediaFile = (file) => {
  if (!file) return null
  if (ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'path_imagem'
  if (ACCEPTED_VIDEO_TYPES.includes(file.type)) return 'path_video'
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
