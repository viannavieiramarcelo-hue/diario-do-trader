import {
  clearSessionRequestCaches,
  createSessionRequestCache,
  getCachedMyAccess,
  getCachedProfile
} from '../sessionRequestCache.js'

describe('sessionRequestCache', () => {
  it('deduplica requests in-flight', async () => {
    clearSessionRequestCaches()
    const fetcher = jest.fn(async () => ({ success: true, data: 1 }))

    const [a, b] = await Promise.all([
      getCachedMyAccess(fetcher),
      getCachedMyAccess(fetcher)
    ])

    expect(a).toEqual(b)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('respeita force para ignorar cache', async () => {
    clearSessionRequestCaches()
    let n = 0
    const fetcher = jest.fn(async () => ({ success: true, data: ++n }))

    await getCachedProfile(fetcher)
    const forced = await getCachedProfile(fetcher, { force: true })

    expect(forced.data).toBe(2)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('createSessionRequestCache expira após TTL', async () => {
    jest.useFakeTimers()
    const cache = createSessionRequestCache('test-key', { ttlMs: 1_000 })
    const fetcher = jest.fn(async () => 'ok')

    await cache.get(fetcher)
    jest.advanceTimersByTime(1_001)
    await cache.get(fetcher)

    expect(fetcher).toHaveBeenCalledTimes(2)
    jest.useRealTimers()
  })
})
