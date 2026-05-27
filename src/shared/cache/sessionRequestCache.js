/**
 * Cache em memória com TTL e deduplicação de requests in-flight (por chave).
 */

/** @type {Map<string, { value: unknown, expiresAt: number }>} */
const entries = new Map()

/** @type {Map<string, Promise<unknown>>} */
const inflight = new Map()

export function createSessionRequestCache(key, { ttlMs = 30_000 } = {}) {
  return {
    async get(fetcher, { force = false } = {}) {
      const cached = entries.get(key)
      if (!force && cached && cached.expiresAt > Date.now()) {
        return cached.value
      }

      const pending = inflight.get(key)
      if (pending) return pending

      const promise = Promise.resolve()
        .then(fetcher)
        .then((value) => {
          entries.set(key, { value, expiresAt: Date.now() + ttlMs })
          inflight.delete(key)
          return value
        })
        .catch((err) => {
          inflight.delete(key)
          throw err
        })

      inflight.set(key, promise)
      return promise
    },

    clear() {
      entries.delete(key)
      inflight.delete(key)
    }
  }
}

const accessCache = createSessionRequestCache('subscription:access', { ttlMs: 30_000 })
const profileCache = createSessionRequestCache('settings:profile', { ttlMs: 60_000 })

export function getCachedMyAccess(fetcher, options) {
  return accessCache.get(fetcher, options)
}

export function getCachedProfile(fetcher, options) {
  return profileCache.get(fetcher, options)
}

export function clearSessionRequestCaches() {
  accessCache.clear()
  profileCache.clear()
}
