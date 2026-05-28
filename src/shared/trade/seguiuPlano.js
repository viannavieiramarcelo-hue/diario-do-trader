/**
 * Normalização de seguiu_plano entre UI (0/1) e Postgres (boolean).
 * Aceita valores legados de import/API (integer 0/1, strings '0'/'1').
 */

export function normalizeSeguiuPlanoToForm(value) {
  if (value == null || value === '') return null
  if (value === true || value === 1 || value === '1') return 1
  if (value === false || value === 0 || value === '0') return 0
  return null
}

export function normalizeSeguiuPlanoToDb(value) {
  const formValue = normalizeSeguiuPlanoToForm(value)
  if (formValue === null) return null
  return formValue === 1
}

export function isSeguiuPlanoSim(value) {
  return normalizeSeguiuPlanoToForm(value) === 1
}

export function isSeguiuPlanoNao(value) {
  return normalizeSeguiuPlanoToForm(value) === 0
}
