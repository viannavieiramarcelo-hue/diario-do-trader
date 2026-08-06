/**
 * Facade debrief do dia via Supabase.
 */

import { dayDebriefService } from './dayDebriefService.js'

export const getAllDayDebriefs = (...args) => dayDebriefService.getAll(...args)
export const upsertDayDebriefNota = (...args) => dayDebriefService.upsertNota(...args)
