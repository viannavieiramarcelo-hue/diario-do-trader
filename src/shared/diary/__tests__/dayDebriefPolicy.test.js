/**
 * @jest-environment node
 */

import {
  DAY_DEBRIEF_MAX_CHARS,
  previewDayDebriefNota,
  sanitizeDayDebriefNota
} from '../dayDebriefPolicy.js'

describe('dayDebriefPolicy', () => {
  it('sanitize aceita null/vazio como limpeza', () => {
    expect(sanitizeDayDebriefNota(null)).toEqual({ valid: true, sanitized: null })
    expect(sanitizeDayDebriefNota('   ')).toEqual({ valid: true, sanitized: null })
  })

  it('sanitize trim e rejeita excesso', () => {
    expect(sanitizeDayDebriefNota('  Dia difícil  ').sanitized).toBe('Dia difícil')
    const tooLong = 'x'.repeat(DAY_DEBRIEF_MAX_CHARS + 1)
    expect(sanitizeDayDebriefNota(tooLong).valid).toBe(false)
  })

  it('preview truncada', () => {
    expect(previewDayDebriefNota('')).toBe(null)
    expect(previewDayDebriefNota('Curto')).toBe('Curto')
    expect(previewDayDebriefNota('abcdefghijklmnopqrs tuvwxyz', 10)).toBe('abcdefghi…')
  })
})
