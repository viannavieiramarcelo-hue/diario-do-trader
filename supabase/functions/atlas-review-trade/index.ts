import { handleCors } from '../_shared/cors.ts'
import { handleAtlasFunctionError } from '../_shared/atlasHandler.ts'
import { requireAtlasAuthedContext } from '../_shared/atlasRequest.ts'
import { fail, ok, readJsonBody } from '../_shared/response.ts'
import { reviewTradeWithAtlas } from '../_shared/atlasCore.ts'
import { resolveGeminiApiKey } from '../_shared/supabase.ts'

const FUNCTION_NAME = 'atlas-review-trade'

type ReviewBody = {
  tradePayload?: Record<string, unknown>
}

Deno.serve(async (req) => {
  const cors = handleCors(req)
  if (cors) return cors

  if (req.method !== 'POST') {
    return fail('Método não permitido.', undefined, 405, req)
  }

  try {
    const { supabase, userId } = await requireAtlasAuthedContext(req)
    const body = await readJsonBody<ReviewBody>(req)

    const tradePayload = body.tradePayload
    if (!tradePayload || typeof tradePayload !== 'object' || Array.isArray(tradePayload)) {
      return fail('Payload do trade inválido.', undefined, 400, req)
    }

    const { apiKey } = await resolveGeminiApiKey(supabase, userId)
    const result = await reviewTradeWithAtlas(apiKey, tradePayload)

    return ok(result, req)
  } catch (err) {
    return handleAtlasFunctionError(FUNCTION_NAME, err, req)
  }
})
