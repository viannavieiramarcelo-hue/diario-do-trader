import { handleCors } from '../_shared/cors.ts'
import { handleAtlasFunctionError } from '../_shared/atlasHandler.ts'
import { consumeAtlasQuotaIfPlatformKey } from '../_shared/atlasRateLimit.ts'
import { fail, ok, readJsonBody } from '../_shared/response.ts'
import { analyzeTradeNarrative } from '../_shared/atlasCore.ts'
import { createUserClient, requireUserId, resolveGeminiApiKey } from '../_shared/supabase.ts'

const FUNCTION_NAME = 'atlas-analyze'

type AnalyzeBody = {
  narrativa?: string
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
    const body = await readJsonBody<AnalyzeBody>(req)

    const narrativa = body.narrativa?.trim()
    if (!narrativa) {
      return fail('Narrativa vazia.', undefined, 400, req)
    }

    const { apiKey, isPlatformKey } = await resolveGeminiApiKey(supabase, userId)
    await consumeAtlasQuotaIfPlatformKey(supabase, 'analyze', isPlatformKey)
    const result = await analyzeTradeNarrative(supabase, userId, apiKey, narrativa)

    return ok(result, req)
  } catch (err) {
    return handleAtlasFunctionError(FUNCTION_NAME, err, req)
  }
})
