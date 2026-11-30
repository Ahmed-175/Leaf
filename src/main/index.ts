import { app, BrowserWindow, Menu, ipcMain, session } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { IPC } from '../shared/ipc'
import {
  beginImport,
  cancelImport,
  commitImport,
  exportData,
  getDataPath,
  loadData,
  readSettingsSync,
  saveData,
  saveDataSync
} from './storage'

if (process.env.LEAF_USER_DATA) {
  const customDataDirectory = path.resolve(process.env.LEAF_USER_DATA)
  fs.mkdirSync(customDataDirectory, { recursive: true })
  app.setPath('userData', customDataDirectory)
}

app.setName('Leaf')
app.setAppUserModelId('com.leaf.workspace')

let mainWindow: BrowserWindow | null = null

function isTrustedSender(url: string): boolean {
  if (url.startsWith('file://')) return true
  const devUrl = process.env.ELECTRON_RENDERER_URL
  return Boolean(devUrl && url.startsWith(devUrl))
}

function registerIpc(): void {
  ipcMain.handle(IPC.load, (event) => {
    if (!isTrustedSender(event.senderFrame?.url ?? '')) throw new Error('Untrusted sender.')
    return loadData()
  })

  ipcMain.handle(IPC.save, (event, data: unknown) => {
    if (!isTrustedSender(event.senderFrame?.url ?? '')) throw new Error('Untrusted sender.')
    return saveData(data)
  })

  ipcMain.on(IPC.saveSync, (event, data: unknown) => {
    if (!isTrustedSender(event.senderFrame?.url ?? '')) {
      event.returnValue = { ok: false, error: 'Untrusted sender.' }
      return
    }
    event.returnValue = saveDataSync(data)
  })

  ipcMain.handle(IPC.exportData, (event, data: unknown) => {
    if (!isTrustedSender(event.senderFrame?.url ?? '')) throw new Error('Untrusted sender.')
    return exportData(data, BrowserWindow.fromWebContents(event.sender))
  })

  ipcMain.handle(IPC.importData, (event) => {
    if (!isTrustedSender(event.senderFrame?.url ?? '')) throw new Error('Untrusted sender.')
    return beginImport(BrowserWindow.fromWebContents(event.sender))
  })

  ipcMain.handle(IPC.commitImport, (event, token: unknown) => {
    if (!isTrustedSender(event.senderFrame?.url ?? '')) throw new Error('Untrusted sender.')
    if (typeof token !== 'string') return { ok: false, error: 'Invalid import token.' }
    return commitImport(token)
  })

  ipcMain.handle(IPC.cancelImport, (event, token: unknown) => {
    if (!isTrustedSender(event.senderFrame?.url ?? '')) throw new Error('Untrusted sender.')
    if (typeof token === 'string') cancelImport(token)
  })

  ipcMain.handle(IPC.dataPath, (event) => {
    if (!isTrustedSender(event.senderFrame?.url ?? '')) throw new Error('Untrusted sender.')
    return getDataPath()
  })

  ipcMain.on(IPC.appearance, (event) => {
    event.returnValue = readSettingsSync()
  })
}

function buildApplicationMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        ...(app.isPackaged
          ? []
          : [
              { role: 'reload' as const },
              { role: 'toggleDevTools' as const },
              { type: 'separator' as const }
            ]),
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function createWindow(): void {
  const theme = readSettingsSync()?.theme ?? 'light'
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'Leaf',
    autoHideMenuBar: true,
    backgroundColor: theme === 'dark' ? '#0c0c0d' : '#f7f7f5',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: true
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== mainWindow?.webContents.getURL()) {
      event.preventDefault()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    }
  })

  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
      callback(false)
    })
    registerIpc()
    buildApplicationMenu()
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
