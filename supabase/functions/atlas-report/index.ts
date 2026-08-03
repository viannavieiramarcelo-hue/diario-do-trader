import { handleCors } from '../_shared/cors.ts'
import { handleAtlasFunctionError } from '../_shared/atlasHandler.ts'
import { requireAtlasAuthedContext } from '../_shared/atlasRequest.ts'
import { fail, ok, readJsonBody } from '../_shared/response.ts'
import { generateWeeklyReport } from '../_shared/atlasCore.ts'
import { resolveGeminiApiKey } from '../_shared/supabase.ts'

const FUNCTION_NAME = 'atlas-report'

type ReportBody = {
  statsPayload?: Record<string, unknown>
  windowLabel?: string
  previousReports?: unknown[]
}

Deno.serve(async (req) => {
  const cors = handleCors(req)
  if (cors) return cors

  if (req.method !== 'POST') {
    return fail('Método não permitido.', undefined, 405, req)
  }

  try {
    const { supabase, userId } = await requireAtlasAuthedContext(req)
    const body = await readJsonBody<ReportBody>(req)

    if (!body.statsPayload || typeof body.statsPayload !== 'object') {
      return fail('Payload de estatísticas inválido.', undefined, 400, req)
    }

    const { apiKey } = await resolveGeminiApiKey(supabase, userId)
    const result = await generateWeeklyReport(apiKey, body.statsPayload, {
      windowLabel: typeof body.windowLabel === 'string' ? body.windowLabel : undefined,
      previousReports: Array.isArray(body.previousReports) ? body.previousReports : []
    })

    return ok(result, req)
  } catch (err) {
    return handleAtlasFunctionError(FUNCTION_NAME, err, req)
  }
})
