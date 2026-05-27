import { AtlasRateLimitError } from './atlasRateLimit.ts'
import { logAtlasFailure } from './logger.ts'
import { fail } from './response.ts'
import { AppAccessError } from './subscriptionAccess.ts'

export function handleAtlasFunctionError(functionName: string, err: unknown, req: Request): Response {
  if (err instanceof AppAccessError) {
    logAtlasFailure(functionName, err, 403)
    return fail(err.message, { code: err.code }, 403, req)
  }

  if (err instanceof AtlasRateLimitError) {
    logAtlasFailure(functionName, err, 429)
    return fail(err.message, { code: err.code, ...err.quota }, 429, req)
  }

  const message = err instanceof Error ? err.message : 'Erro inesperado no ATLAS.'
  logAtlasFailure(functionName, err, 500)
  return fail(message, undefined, 500, req)
}
