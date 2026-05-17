/**
 * Garante colunas ATLAS em bases inconsistentes (ex.: v14 falhou sem registo
 * mas colunas parciais existem; MAX(version) já 15).
 */

import { ensureTradesAtlasColumns } from './atlasColumnsHelper.js'

export default {
  version: 16,
  name: 'ensure_atlas_columns',

  async upFn(sqliteDb) {
    await ensureTradesAtlasColumns(sqliteDb)
  },

  down: `SELECT 1;`
}
