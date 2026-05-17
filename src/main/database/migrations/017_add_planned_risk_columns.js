/**
 * Colunas de auditoria: risco planejado (1R) gravado no momento do save.
 */

import { addColumnIfMissing } from './atlasColumnsHelper.js'

export default {
  version: 17,
  name: 'add_planned_risk_columns',

  async upFn(sqliteDb) {
    await addColumnIfMissing(sqliteDb, 'trades', 'risco_planejado_brl', 'REAL')
    await addColumnIfMissing(sqliteDb, 'trades', 'risco_pts_ate_stop', 'REAL')
  },

  down: 'SELECT 1;'
}
