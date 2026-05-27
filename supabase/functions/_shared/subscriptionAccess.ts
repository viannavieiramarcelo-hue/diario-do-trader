import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

export class AppAccessError extends Error {
  readonly code = 'APP_ACCESS_DENIED'

  constructor(
    message = 'Assinatura ou trial expirado. Renove o acesso para continuar.'
  ) {
    super(message)
    this.name = 'AppAccessError'
  }
}

export async function requireAppAccess(supabase: SupabaseClient): Promise<void> {
  const { data, error } = await supabase.rpc('has_active_app_access')

  if (error) {
    throw new Error(error.message || 'Falha ao verificar acesso ao app.')
  }

  if (data !== true) {
    throw new AppAccessError()
  }
}
