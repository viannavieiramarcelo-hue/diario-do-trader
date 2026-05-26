type LogLevel = 'debug' | 'info' | 'warn' | 'error'

type EdgeLogContext = Record<string, unknown>

function writeLog(level: LogLevel, message: string, context: EdgeLogContext = {}) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    message,
    runtime: 'supabase-edge',
    ...context
  }

  const line = JSON.stringify(payload)

  if (level === 'error') {
    console.error(line)
    return
  }

  if (level === 'warn') {
    console.warn(line)
    return
  }

  console.log(line)
}

export function logEdgeEvent(level: LogLevel, message: string, context: EdgeLogContext = {}) {
  writeLog(level, message, context)
}

export function logAtlasFailure(functionName: string, err: unknown, status: number) {
  const errorMessage = err instanceof Error ? err.message : 'Erro inesperado no ATLAS.'

  logEdgeEvent(status === 429 ? 'warn' : 'error', `${functionName}.failure`, {
    function: functionName,
    status,
    error: errorMessage,
    ...(err instanceof Error && err.name ? { error_name: err.name } : {})
  })
}
