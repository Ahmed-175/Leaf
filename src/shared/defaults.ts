import type { LeafData, Settings } from './types'
import { DATA_VERSION } from './types'

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  theme: 'light',
  englishFont: 'jetbrains-mono',
  arabicFont: 'ibm-plex-sans-arabic',
  englishFontSize: 16,
  arabicFontSize: 17,
  countdownMinutes: 25
}

export function defaultSettings(): Settings {
  return { ...DEFAULT_SETTINGS }
}

export function createEmptyData(now = new Date().toISOString()): LeafData {
  return {
    version: DATA_VERSION,
    createdAt: now,
    updatedAt: now,
    rootIds: [],
    inboxIds: [],
    nodes: {},
    activeTimer: null,
    settings: defaultSettings()
  }
}
