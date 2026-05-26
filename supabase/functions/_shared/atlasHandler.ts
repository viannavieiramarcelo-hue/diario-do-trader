import { AtlasRateLimitError } from './atlasRateLimit.ts'
import { logAtlasFailure } from './logger.ts'
import { fail } from './response.ts'

export function handleAtlasFunctionError(functionName: string, err: unknown, req: Request): Response {
  if (err instanceof AtlasRateLimitError) {
    logAtlasFailure(functionName, err, 429)
    return fail(err.message, { code: err.code, ...err.quota }, 429, req)
  }

  const message = err instanceof Error ? err.message : 'Erro inesperado no ATLAS.'
  logAtlasFailure(functionName, err, 500)
  return fail(message, undefined, 500, req)
}
