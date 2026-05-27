import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

import { createUserClient, requireUserId } from './supabase.ts'
import { requireAppAccess } from './subscriptionAccess.ts'

export type AtlasAuthedContext = {
  supabase: SupabaseClient
  userId: string
}

/**
 * Pré-requisitos ATLAS (todas as Edge Functions):
 * 1. JWT válido
 * 2. trial ou assinatura ativa (has_active_app_access)
 */
export async function requireAtlasAuthedContext(req: Request): Promise<AtlasAuthedContext> {
  const supabase = createUserClient(req.headers.get('Authorization'))
  const userId = await requireUserId(supabase)
  await requireAppAccess(supabase)
  return { supabase, userId }
}
