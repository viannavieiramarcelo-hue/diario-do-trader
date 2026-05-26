import { handleCors } from '../_shared/cors.ts'
import { handleAtlasFunctionError } from '../_shared/atlasHandler.ts'
import { consumeAtlasQuotaIfPlatformKey } from '../_shared/atlasRateLimit.ts'
import { fail, ok, readJsonBody } from '../_shared/response.ts'
import { chatWithAtlas } from '../_shared/atlasCore.ts'
import { createUserClient, requireUserId, resolveGeminiApiKey } from '../_shared/supabase.ts'

const FUNCTION_NAME = 'atlas-chat'

type ChatBody = {
  message?: string
  history?: Array<{ role: 'user' | 'model'; text: string }>
  contextData?: Record<string, unknown>
}

Deno.serve(async (req) => {
  const cors = handleCors(req)
  if (cors) return cors

  if (req.method !== 'POST') {
    return fail('Método não permitido.', undefined, 405, req)
  }

  try {
    const supabase = createUserClient(req.headers.get('Authorization'))
    const userId = await requireUserId(supabase)
    const body = await readJsonBody<ChatBody>(req)

    const message = body.message?.trim()
    if (!message) {
      return fail('Mensagem vazia.', undefined, 400, req)
    }

    const { apiKey, isPlatformKey } = await resolveGeminiApiKey(supabase, userId)
    await consumeAtlasQuotaIfPlatformKey(supabase, 'chat', isPlatformKey)
    const result = await chatWithAtlas(
      apiKey,
      message,
      Array.isArray(body.history) ? body.history : [],
      body.contextData && typeof body.contextData === 'object' ? body.contextData : {}
    )

    return ok(result, req)
  } catch (err) {
    return handleAtlasFunctionError(FUNCTION_NAME, err, req)
  }
})
