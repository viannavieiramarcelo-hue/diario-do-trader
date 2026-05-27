import fs from 'fs'
import path from 'path'

import { ATLAS_GEMINI_MODEL } from '../atlasModel.js'

const repoRoot = path.resolve(__dirname, '../../../..')

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8')
}

describe('atlasModelPinning', () => {
  test('constants.ts exporta o mesmo modelo que o frontend', () => {
    const src = readRepoFile('supabase/functions/_shared/atlas/constants.ts')
    const match = src.match(/export const ATLAS_MODEL = '([^']+)'/)

    expect(match).not.toBeNull()
    expect(match[1]).toBe(ATLAS_GEMINI_MODEL)
  })

  test('gemini.ts usa ATLAS_MODEL importado (sem modelo hardcoded)', () => {
    const src = readRepoFile('supabase/functions/_shared/gemini.ts')

    expect(src).toContain("import { ATLAS_MODEL } from './atlas/constants.ts'")
    expect(src).toMatch(/model:\s*ATLAS_MODEL/)
    expect(src).not.toMatch(/model:\s*['"]gemini-/)
  })
})
