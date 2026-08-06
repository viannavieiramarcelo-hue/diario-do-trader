import { handleCors } from '../_shared/cors.ts'
import { handleAtlasFunctionError } from '../_shared/atlasHandler.ts'
import { requireAtlasAuthedContext } from '../_shared/atlasRequest.ts'
import { fail, ok, readJsonBody } from '../_shared/response.ts'
import { resolveGeminiApiKey } from '../_shared/supabase.ts'
import { transcribeAudioContent } from '../_shared/gemini.ts'

const FUNCTION_NAME = 'atlas-transcribe'

/** Espelha src/shared/atlas/voicePolicy.js (edge não importa o frontend). */
const MAX_AUDIO_BYTES = 2 * 1024 * 1024
const ACCEPTED_MIME = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mp3'
])

type TranscribeBody = {
  audioBase64?: string
  mimeType?: string
}

function normalizeMime(mimeType: string | undefined): string {
  if (!mimeType) return ''
  return mimeType.split(';')[0].trim().toLowerCase()
}

/** Estimativa grosseira do tamanho do binário a partir do base64. */
function approxDecodedBytes(base64: string): number {
  const len = base64.length
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.floor((len * 3) / 4) - padding
}

Deno.serve(async (req) => {
  const cors = handleCors(req)
  if (cors) return cors

  if (req.method !== 'POST') {
    return fail('Método não permitido.', undefined, 405, req)
  }

  try {
    const { supabase, userId } = await requireAtlasAuthedContext(req)
    const body = await readJsonBody<TranscribeBody>(req)

    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : ''
    const mimeType = normalizeMime(body.mimeType)

    if (!audioBase64) {
      return fail('Áudio vazio.', undefined, 400, req)
    }
    if (!ACCEPTED_MIME.has(mimeType)) {
      return fail('Formato de áudio não suportado.', undefined, 400, req)
    }
    if (approxDecodedBytes(audioBase64) > MAX_AUDIO_BYTES) {
      return fail('Áudio muito grande (máx. 2 MB).', undefined, 400, req)
    }

    const { apiKey } = await resolveGeminiApiKey(supabase, userId)
    const transcript = await transcribeAudioContent({
      apiKey,
      mimeType,
      audioBase64
    })

    return ok({ transcript }, req)
  } catch (err) {
    return handleAtlasFunctionError(FUNCTION_NAME, err, req)
  }
})
