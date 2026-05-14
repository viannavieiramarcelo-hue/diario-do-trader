/**
 * Colunas ATLAS / narrativa (narrativa_bruta, atlas_analysis, modelo_al_brooks, mfe, mae).
 * version 14: mantida para compatibilidade com bases que já aplicaram esta migration.
 *
 * Idempotente via PRAGMA table_info — evita duplicate column se já existir narrativa_bruta
 * ou outras colunas (migration parcial / rollback intermédio).
 */

import { ensureTradesAtlasColumns } from './atlasColumnsHelper.js'

export default {
  version: 14,
  name: 'add_atlas_fields',

  async upFn(sqliteDb) {
    await ensureTradesAtlasColumns(sqliteDb)
  },

  down: `
    ALTER TABLE trades DROP COLUMN narrativa_bruta;
    ALTER TABLE trades DROP COLUMN atlas_analysis;
    ALTER TABLE trades DROP COLUMN modelo_al_brooks;
    ALTER TABLE trades DROP COLUMN mfe;
    ALTER TABLE trades DROP COLUMN mae;
  `
}
