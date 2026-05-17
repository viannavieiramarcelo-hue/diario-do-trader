/**
 * Migration 015 — placeholder da cadeia ATLAS
 *
 * Historicamente este ficheiro tentava adicionar colunas já criadas na
 * migration 14 (011_add_atlas_fields.js): atlas_analysis, modelo_al_brooks,
 * mfe, mae — gerando "duplicate column name" em bases novas após a v14.
 *
 * A versão 15 mantém-se para quem já registou esta migration na tabela
 * `migrations`; o SQL efetivo é um no-op seguro.
 */
export default {
  version: 15,
  name: 'add_missing_atlas_fields',

  up: `SELECT 1;`,

  down: `SELECT 1;`
}
