import { handleCors } from '../_shared/cors.ts'
import { fail, ok, readJsonBody } from '../_shared/response.ts'
import { generateWeeklyReport } from '../_shared/atlasCore.ts'
import { createUserClient, requireUserId, resolveGeminiApiKey } from '../_shared/supabase.ts'

type ReportBody = {
  statsPayload?: Record<string, unknown>
}

Deno.serve(async (req) => {
  const cors = handleCors(req)
  if (cors) return cors

  if (req.method !== 'POST') {
    return fail('Método não permitido.', undefined, 405)
  }

  try {
    const supabase = createUserClient(req.headers.get('Authorization'))
    await requireUserId(supabase)
    const body = await readJsonBody<ReportBody>(req)

    if (!body.statsPayload || typeof body.statsPayload !== 'object') {
      return fail('Payload de estatísticas inválido.')
    }

    const apiKey = await resolveGeminiApiKey(supabase, userId)
    const result = await generateWeeklyReport(apiKey, body.statsPayload)

    return ok(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro inesperado no ATLAS.'
    return fail(message, undefined, 500)
  }
})
