import { resolveCorsHeaders } from './cors.ts'

export type IpcSuccess<T> = { success: true; data: T }
export type IpcFailure = { success: false; message: string; errors?: unknown }

function jsonResponseHeaders(req: Request): Record<string, string> {
  return {
    ...resolveCorsHeaders(req),
    'Content-Type': 'application/json'
  }
}

export function ok<T>(data: T, req: Request): Response {
  const body: IpcSuccess<T> = { success: true, data }
  return new Response(JSON.stringify(body), {
    headers: jsonResponseHeaders(req)
  })
}

export function fail(
  message: string,
  errors: unknown | undefined,
  status: number,
  req: Request
): Response {
  const body: IpcFailure = { success: false, message, ...(errors !== undefined ? { errors } : {}) }
  return new Response(JSON.stringify(body), {
    status,
    headers: jsonResponseHeaders(req)
  })
}

export async function readJsonBody<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T
  } catch {
    throw new Error('Corpo da requisição inválido.')
  }
}
