import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/ipc'
import { ARABIC_FONT_STACKS, ENGLISH_FONT_STACKS } from '../shared/fonts'
import type { LeafApi, SaveResult, Settings } from '../shared/types'

const api: LeafApi = {
  load: () => ipcRenderer.invoke(IPC.load),
  save: (data: unknown) => ipcRenderer.invoke(IPC.save, data),
  saveSync: (data: unknown) => ipcRenderer.sendSync(IPC.saveSync, data) as SaveResult,
  exportData: (data: unknown) => ipcRenderer.invoke(IPC.exportData, data),
  importData: () => ipcRenderer.invoke(IPC.importData),
  commitImport: (token: string) => ipcRenderer.invoke(IPC.commitImport, token),
  cancelImport: (token: string) => ipcRenderer.invoke(IPC.cancelImport, token),
  getDataPath: () => ipcRenderer.invoke(IPC.dataPath)
}

function applyInitialAppearance(): void {
  try {
    const settings = ipcRenderer.sendSync(IPC.appearance) as Settings | null
    if (!settings) return
    const root = document.documentElement
    if (!root) return
    root.classList.toggle('dark', settings.theme === 'dark')
    root.lang = settings.language
    root.dir = settings.language === 'ar' ? 'rtl' : 'ltr'
    root.style.setProperty('--font-en', ENGLISH_FONT_STACKS[settings.englishFont])
    root.style.setProperty('--font-ar', ARABIC_FONT_STACKS[settings.arabicFont])
    root.style.fontSize = `${
      settings.language === 'ar' ? settings.arabicFontSize : settings.englishFontSize
    }px`
  } catch {
    // The renderer will apply appearance again after loading the workspace.
  }
}

if (document.documentElement) {
  applyInitialAppearance()
} else {
  window.addEventListener('DOMContentLoaded', applyInitialAppearance, { once: true })
}

contextBridge.exposeInMainWorld('leaf', api)
