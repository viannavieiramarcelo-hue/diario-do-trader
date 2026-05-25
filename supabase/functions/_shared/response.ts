import { corsHeaders } from './cors.ts'

export type IpcSuccess<T> = { success: true; data: T }
export type IpcFailure = { success: false; message: string; errors?: unknown }

export function ok<T>(data: T): Response {
  const body: IpcSuccess<T> = { success: true, data }
  return new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

export function fail(message: string, errors?: unknown, status = 400): Response {
  const body: IpcFailure = { success: false, message, ...(errors !== undefined ? { errors } : {}) }
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

export async function readJsonBody<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T
  } catch {
    throw new Error('Corpo da requisição inválido.')
  }
}
