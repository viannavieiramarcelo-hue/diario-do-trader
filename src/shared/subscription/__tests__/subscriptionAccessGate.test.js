import fs from 'fs'
import path from 'path'

import { APP_ACCESS_DENIED_MESSAGE } from '../../subscription/subscriptionAccessCore.js'

const repoRoot = path.resolve(__dirname, '../../../..')

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8')
}

describe('subscriptionAccessGate (Edge Functions)', () => {
  test('requireAppAccess consulta has_active_app_access', () => {
    const src = readRepoFile('supabase/functions/_shared/subscriptionAccess.ts')

    expect(src).toContain("rpc('has_active_app_access')")
    expect(src).toContain('class AppAccessError')
    expect(src).toContain("code = 'APP_ACCESS_DENIED'")
  })

  test('requireAtlasAuthedContext exige JWT + assinatura/trial', () => {
    const src = readRepoFile('supabase/functions/_shared/atlasRequest.ts')

    expect(src).toContain('requireUserId')
    expect(src).toContain('requireAppAccess')
    expect(src).toMatch(/trial ou assinatura ativa/i)
  })

  test('mensagem de acesso negado alinhada entre frontend e Edge', () => {
    const src = readRepoFile('supabase/functions/_shared/subscriptionAccess.ts')

    expect(src).toContain(APP_ACCESS_DENIED_MESSAGE)
  })

  test('handlers ATLAS mapeiam AppAccessError para 403', () => {
    const src = readRepoFile('supabase/functions/_shared/atlasHandler.ts')

    expect(src).toContain('AppAccessError')
    expect(src).toContain('403')
  })
})
