import { handleCors } from '../_shared/cors.ts'
import { fail, ok, readJsonBody } from '../_shared/response.ts'
import { analyzeTradeNarrative } from '../_shared/atlasCore.ts'
import { createUserClient, requireUserId, resolveGeminiApiKey } from '../_shared/supabase.ts'

type AnalyzeBody = {
  narrativa?: string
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
    const body = await readJsonBody<AnalyzeBody>(req)

    const narrativa = body.narrativa?.trim()
    if (!narrativa) {
      return fail('Narrativa vazia.')
    }

    const apiKey = await resolveGeminiApiKey(supabase, userId)
    const result = await analyzeTradeNarrative(supabase, userId, apiKey, narrativa)

    return ok(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro inesperado no ATLAS.'
    return fail(message, undefined, 500)
  }
})
