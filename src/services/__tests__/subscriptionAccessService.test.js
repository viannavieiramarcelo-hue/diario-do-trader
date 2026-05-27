import { clearSessionRequestCaches } from '@shared/cache/sessionRequestCache.js'
import { supabase } from '../../lib/supabaseClient.js'
import { getMyAccess } from '../subscriptionAccessService.js'

describe('subscriptionAccessService', () => {
  beforeEach(() => {
    clearSessionRequestCaches()
    supabase.rpc.mockReset()
    supabase.rpc.mockResolvedValue({ data: null, error: null })
  })

  test('getMyAccess chama RPC get_my_access e normaliza snapshot', async () => {
    supabase.rpc.mockResolvedValueOnce({
      data: {
        has_access: true,
        subscription_status: 'active',
        trial_days_remaining: 0,
        access_reason: 'subscription'
      },
      error: null
    })

    const res = await getMyAccess({ force: true })

    expect(supabase.rpc).toHaveBeenCalledWith('get_my_access')
    expect(res.success).toBe(true)
    expect(res.data).toMatchObject({
      has_access: true,
      subscription_status: 'active',
      access_reason: 'subscription'
    })
  })

  test('getMyAccess retorna fail quando RPC falha', async () => {
    supabase.rpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'Not authenticated' }
    })

    const res = await getMyAccess({ force: true })

    expect(res.success).toBe(false)
    expect(res.message).toBe('Not authenticated')
  })

  test('getMyAccess usa cache entre chamadas', async () => {
    supabase.rpc.mockResolvedValue({
      data: { has_access: true, subscription_status: 'trialing', trial_days_remaining: 3 },
      error: null
    })

    await getMyAccess()
    await getMyAccess()

    expect(supabase.rpc).toHaveBeenCalledTimes(1)
  })
})
