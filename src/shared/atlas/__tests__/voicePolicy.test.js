/**
 * @jest-environment jsdom
 */

import {
  ATLAS_VOICE_MAX_BYTES,
  blobToBase64,
  isAcceptedAudioMimeType,
  normalizeAudioMimeType,
  validateAudioBlob
} from '../voicePolicy.js'

describe('voicePolicy', () => {
  it('normaliza MIME com codecs', () => {
    expect(normalizeAudioMimeType('audio/webm;codecs=opus')).toBe('audio/webm')
    expect(isAcceptedAudioMimeType('audio/webm;codecs=opus')).toBe(true)
    expect(isAcceptedAudioMimeType('video/mp4')).toBe(false)
  })

  it('valida blob por tamanho e tipo', () => {
    const okBlob = new Blob([new Uint8Array(16)], { type: 'audio/webm' })
    expect(validateAudioBlob(okBlob).valid).toBe(true)

    const empty = new Blob([], { type: 'audio/webm' })
    expect(validateAudioBlob(empty).valid).toBe(false)

    const huge = new Blob([new Uint8Array(ATLAS_VOICE_MAX_BYTES + 1)], { type: 'audio/webm' })
    expect(validateAudioBlob(huge).valid).toBe(false)
    expect(validateAudioBlob(okBlob, 'audio/wav').valid).toBe(true)
  })

  it('blobToBase64 remove prefixo data:', async () => {
    const blob = new Blob(['abc'], { type: 'audio/webm' })
    const b64 = await blobToBase64(blob)
    expect(b64).toBeTruthy()
    expect(b64.includes('data:')).toBe(false)
    expect(b64.includes(',')).toBe(false)
  })
})
