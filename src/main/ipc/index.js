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
}

// Re-export individual registrations for selective use
export {
  registerTradeHandlers,
  registerMediaHandlers,
  registerBackupHandlers,
  registerFiscalHandlers,
  registerSettingsHandlers
}
