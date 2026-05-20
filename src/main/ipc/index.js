/**
 * IPC Handlers - Central Registration
 *
 * Registers all IPC handlers from modular files.
 * Call registerAllHandlers() during app initialization.
 */

import { registerTradeHandlers } from './trades.js'
import { registerMediaHandlers } from './media.js'
import { registerBackupHandlers } from './backup.js'
import { registerFiscalHandlers } from './fiscal.js'
import { registerSettingsHandlers } from './settings.js'
import { registerAtlasHandlers } from './atlas.js'
import { registerImportHandlers } from './import.js'
import { registerPregaoFiscalHandlers } from './pregaoFiscal.js'

/**
 * Registers all IPC handlers
 * Should be called once during app.whenReady()
 */
export function registerAllHandlers() {
  registerTradeHandlers()
  registerMediaHandlers()
  registerBackupHandlers()
  registerFiscalHandlers()
  registerSettingsHandlers()
  registerAtlasHandlers()
  registerImportHandlers()
  registerPregaoFiscalHandlers()
}

// Re-export individual registrations for selective use
export {
  registerTradeHandlers,
  registerMediaHandlers,
  registerBackupHandlers,
  registerFiscalHandlers,
  registerSettingsHandlers,
  registerAtlasHandlers,
  registerImportHandlers
}
