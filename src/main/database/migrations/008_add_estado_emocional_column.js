/**
 * Migration 008: Adicionar coluna estado_emocional
 *
 * Adiciona a coluna estado_emocional na tabela trades.
 * Valores possíveis: NULL, 'Calmo', 'Ansioso', 'Eufórico', 'Medo', 'Tilt'
 *
 * @migration
 * @version 8
 */

export default {
  version: 8,
  name: 'add_estado_emocional_column',

  up: `
    ALTER TABLE trades ADD COLUMN estado_emocional TEXT DEFAULT NULL;
  `,

  down: `
    ALTER TABLE trades DROP COLUMN estado_emocional;
  `
}
