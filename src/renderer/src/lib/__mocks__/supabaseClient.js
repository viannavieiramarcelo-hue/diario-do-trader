export const isSupabaseConfigured = false

export const supabaseConfig = Object.freeze({
  url: null,
  configured: false,
  authStorageKey: 'dtt-supabase-auth'
})

export function assertSupabaseConfigured() {
  throw new Error('Supabase não configurado (mock).')
}

export function formatSupabaseAuthError(error) {
  return error?.message ?? 'Erro de autenticação (mock).'
}

const noopSub = { unsubscribe: () => {} }

export const supabase = {
  auth: {
    getSession: () => Promise.resolve({ data: { session: null }, error: null }),
    getUser: () => Promise.resolve({ data: { user: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: noopSub } }),
    signInWithPassword: () =>
      Promise.resolve({ data: { session: null, user: null }, error: null }),
    signUp: () => Promise.resolve({ data: { session: null, user: null }, error: null }),
    signOut: () => Promise.resolve({ error: null }),
    resetPasswordForEmail: () => Promise.resolve({ data: {}, error: null }),
    updateUser: () => Promise.resolve({ data: { user: null }, error: null })
  },
  from: () => ({
    select: () => Promise.resolve({ data: [], error: null })
  }),
  storage: {
    from: () => ({
      upload: () => Promise.resolve({ data: null, error: null }),
      createSignedUrl: () => Promise.resolve({ data: null, error: null })
    })
  }
}
