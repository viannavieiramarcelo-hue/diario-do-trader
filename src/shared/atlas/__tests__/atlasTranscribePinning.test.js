/**
 * @jest-environment node
 */

import { readFileSync } from 'fs'
import { join } from 'path'

function readRepoFile(relativePath) {
  return readFileSync(join(process.cwd(), relativePath), 'utf8')
}

describe('atlas-transcribe pinning', () => {
  it('edge function existe e exige áudio + mime', () => {
    const src = readRepoFile('supabase/functions/atlas-transcribe/index.ts')
    expect(src).toMatch(/requireAtlasAuthedContext/)
    expect(src).toMatch(/transcribeAudioContent/)
    expect(src).toMatch(/audioBase64/)
    expect(src).toMatch(/mimeType/)
  })

  it('gemini.ts expõe helper multimodal com inlineData', () => {
    const src = readRepoFile('supabase/functions/_shared/gemini.ts')
    expect(src).toMatch(/export async function transcribeAudioContent/)
    expect(src).toMatch(/inlineData/)
  })

  it('script de deploy inclui atlas-transcribe', () => {
    const pkg = JSON.parse(readRepoFile('package.json'))
    expect(pkg.scripts['supabase:deploy:atlas']).toMatch(/atlas-transcribe/)
  })
})
