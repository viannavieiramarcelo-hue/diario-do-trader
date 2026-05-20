/**
 * Índice de Migrations
 *
 * Exporta todas as migrations em ordem de versão.
 * Novas migrations devem ser adicionadas aqui.
 *
 * @module database/migrations
 */

import migration001 from './001_initial_schema.js'
import migration002 from './002_add_indexes.js'
import migration003 from './003_add_constraints.js'
import migration004 from './004_darf_payments.js'
import migration005 from './005_add_favorite_column.js'
import migration006 from './006_add_favorite_index.js'
import migration007 from './007_add_seguiu_plano_column.js'
import migration008 from './008_add_estado_emocional_column.js'
import migration009 from './009_add_nota_execucao_column.js'
import migration010 from './010_add_contexto_mercado_column.js'
import migration011 from './011_add_atlas_fields.js'
import migration015 from './015_add_missing_atlas_fields.js'
import migration016 from './016_ensure_atlas_columns.js'
import migration017 from './017_add_planned_risk_columns.js'
import migration018 from './018_pregao_fiscal.js'

/**
 * Array de migrations ordenadas por versão
 *
 * IMPORTANTE: Nunca modifique migrations já aplicadas!
 * Para fazer alterações, crie uma nova migration.
 */
export const migrations = [
  migration001,
  migration002,
  migration003,
  migration004,
  migration005,
  migration006,
  migration007,
  migration008,
  migration009,
  migration010,
  migration011,
  migration015,
  migration016,
  migration017,
  migration018
]

export default migrations
