/**
 * IPC Handlers for Media Utilities
 * Handles garbage collection and media statistics
 */

import { ipcMain } from 'electron'
import { ipcResponse } from '../utils/dbHelpers.js'
import { runGarbageCollector, getMediaStats } from '../mediaManager.js'

/**
 * Registers all media-related IPC handlers
 * Call this function during app initialization
 */
export function registerMediaHandlers() {
  // Run garbage collector to clean up orphaned media files
  ipcMain.handle('run-garbage-collector', async () => {
    return ipcResponse(runGarbageCollector())
  })

  // Get media storage statistics
  ipcMain.handle('get-media-stats', async () => {
    return ipcResponse(getMediaStats())
  })
}
