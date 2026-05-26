import { handleCors } from '../_shared/cors.ts'
import { logEdgeEvent } from '../_shared/logger.ts'
import { fail, ok } from '../_shared/response.ts'
import {
  createServiceClient,
  createUserClient,
  requireUserId
} from '../_shared/supabase.ts'

const FUNCTION_NAME = 'account-delete'
const TRADE_MEDIA_BUCKET = 'trade-media'

async function collectStoragePaths(
  serviceClient: ReturnType<typeof createServiceClient>,
  prefix: string
): Promise<string[]> {
  const paths: string[] = []

  const { data, error } = await serviceClient.storage.from(TRADE_MEDIA_BUCKET).list(prefix, {
    limit: 1000
  })

  if (error) {
    throw new Error(error.message || 'Falha ao listar mídia da conta.')
  }

  for (const item of data ?? []) {
    const itemPath = prefix ? `${prefix}/${item.name}` : item.name

    if (item.metadata) {
      paths.push(itemPath)
      continue
    }

    const nested = await collectStoragePaths(serviceClient, itemPath)
    paths.push(...nested)
  }

  return paths
}

async function removeUserStorage(
  serviceClient: ReturnType<typeof createServiceClient>,
  userId: string
) {
  const paths = await collectStoragePaths(serviceClient, userId)
  if (paths.length === 0) return 0

  const chunkSize = 100
  for (let index = 0; index < paths.length; index += chunkSize) {
    const chunk = paths.slice(index, index + chunkSize)
    const { error } = await serviceClient.storage.from(TRADE_MEDIA_BUCKET).remove(chunk)
    if (error) {
      throw new Error(error.message || 'Falha ao remover mídia da conta.')
    }
  }

  return paths.length
}

Deno.serve(async (req) => {
  const cors = handleCors(req)
  if (cors) return cors

  if (req.method !== 'POST') {
    return fail('Método não permitido.', undefined, 405, req)
  }

  try {
    const userClient = createUserClient(req.headers.get('Authorization'))
    const userId = await requireUserId(userClient)
    const serviceClient = createServiceClient()

    const mediaRemoved = await removeUserStorage(serviceClient, userId)

    await serviceClient.rpc('log_system_audit_event', {
      p_user_id: userId,
      p_action: 'account.deleted',
      p_entity_type: 'account',
      p_entity_id: userId,
      p_metadata: { media_objects_removed: mediaRemoved }
    })

    const { error: deleteError } = await serviceClient.auth.admin.deleteUser(userId)
    if (deleteError) {
      throw new Error(deleteError.message || 'Falha ao excluir conta.')
    }

    logEdgeEvent('info', `${FUNCTION_NAME}.success`, {
      function: FUNCTION_NAME,
      media_objects_removed: mediaRemoved
    })

    return ok({ deleted: true, mediaObjectsRemoved: mediaRemoved }, req)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro inesperado ao excluir conta.'
    logEdgeEvent('error', `${FUNCTION_NAME}.failure`, {
      function: FUNCTION_NAME,
      error: message
    })
    return fail(message, undefined, 500, req)
  }
})
