/**
 * @jest-environment node
 */

import {
  QUALITATIVE_PATCH_FIELDS,
  validateQualitativePatch
} from '../tradeValidator.js'

describe('validateQualitativePatch()', () => {
  it('exporta os 4 campos do sinal comportamental', () => {
    expect([...QUALITATIVE_PATCH_FIELDS]).toEqual([
      'setup',
      'contexto_mercado',
      'estado_emocional',
      'seguiu_plano'
    ])
  })

  it('rejeita payload vazio ou não-objeto', () => {
    expect(validateQualitativePatch({}).valid).toBe(false)
    expect(validateQualitativePatch(null).valid).toBe(false)
    expect(validateQualitativePatch([]).valid).toBe(false)
    expect(validateQualitativePatch({}).errors._form).toMatch(/ao menos um campo/i)
  })

  it('rejeita campos desconhecidos', () => {
    const res = validateQualitativePatch({
      setup: 'ORB',
      preco_entrada: 100
    })
    expect(res.valid).toBe(false)
    expect(res.errors.preco_entrada).toMatch(/não permitido/i)
  })

  it('aceita patch parcial com enums válidos', () => {
    const res = validateQualitativePatch({
      estado_emocional: 'Tilt',
      contexto_mercado: 'Abertura',
      seguiu_plano: 0
    })
    expect(res.valid).toBe(true)
    expect(res.sanitized).toEqual({
      estado_emocional: 'Tilt',
      contexto_mercado: 'Abertura',
      seguiu_plano: 0
    })
  })

  it('normaliza seguiu_plano boolean → 0/1', () => {
    expect(validateQualitativePatch({ seguiu_plano: true }).sanitized.seguiu_plano).toBe(1)
    expect(validateQualitativePatch({ seguiu_plano: false }).sanitized.seguiu_plano).toBe(0)
  })

  it('permite limpar campo com null ou string vazia', () => {
    const res = validateQualitativePatch({
      setup: '',
      estado_emocional: null
    })
    expect(res.valid).toBe(true)
    expect(res.sanitized.setup).toBe(null)
    expect(res.sanitized.estado_emocional).toBe(null)
  })

  it('rejeita enum inválido de emoção/contexto', () => {
    expect(validateQualitativePatch({ estado_emocional: 'Feliz' }).valid).toBe(false)
    expect(validateQualitativePatch({ contexto_mercado: 'Tendência' }).valid).toBe(false)
  })

  it('sanitiza setup (trim + remove caracteres de controle)', () => {
    const res = validateQualitativePatch({ setup: '  ORB\u0000  ' })
    expect(res.valid).toBe(true)
    expect(res.sanitized.setup).toBe('ORB')
  })
})
