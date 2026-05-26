import { handleCors } from '../_shared/cors.ts'
import { AtlasRateLimitError, consumeAtlasQuotaIfPlatformKey } from '../_shared/atlasRateLimit.ts'
import { fail, ok, readJsonBody } from '../_shared/response.ts'
import { chatWithAtlas } from '../_shared/atlasCore.ts'
import { createUserClient, requireUserId, resolveGeminiApiKey } from '../_shared/supabase.ts'

type ChatBody = {
  message?: string
  history?: Array<{ role: 'user' | 'model'; text: string }>
  contextData?: Record<string, unknown>
}

function handleAtlasError(err: unknown): Response {
  if (err instanceof AtlasRateLimitError) {
    return fail(err.message, { code: err.code, ...err.quota }, 429)
  }

  const message = err instanceof Error ? err.message : 'Erro inesperado no ATLAS.'
  return fail(message, undefined, 500)
}

Deno.serve(async (req) => {
  const cors = handleCors(req)
  if (cors) return cors

  if (req.method !== 'POST') {
    return fail('Método não permitido.', undefined, 405)
  }

  try {
    const supabase = createUserClient(req.headers.get('Authorization'))
    const userId = await requireUserId(supabase)
    const body = await readJsonBody<ChatBody>(req)

    const message = body.message?.trim()
    if (!message) {
      return fail('Mensagem vazia.')
    }

    const { apiKey, isPlatformKey } = await resolveGeminiApiKey(supabase, userId)
    await consumeAtlasQuotaIfPlatformKey(supabase, 'chat', isPlatformKey)
    const result = await chatWithAtlas(
      apiKey,
      message,
      Array.isArray(body.history) ? body.history : [],
      body.contextData && typeof body.contextData === 'object' ? body.contextData : {}
    )

    return ok(result)
  } catch (err) {
    return handleAtlasError(err)
  }
})
