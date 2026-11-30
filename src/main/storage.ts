import { app, BrowserWindow, dialog } from 'electron'
import { promises as fsp } from 'node:fs'
import * as fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { createEmptyData } from '../shared/defaults'
import { makeBackupFile, normalizeData, summarizeData } from '../shared/validation'
import type {
  CommitImportResult,
  ExportResult,
  ImportPending,
  ImportResult,
  LeafData,
  LoadResult,
  LoadWarning,
  SaveResult,
  Settings
} from '../shared/types'

const MAX_FILE_BYTES = 120 * 1024 * 1024
const BACKUP_INTERVAL_MS = 5 * 60 * 1000
const PENDING_IMPORT_TTL_MS = 30 * 60 * 1000

let pendingWrites: Promise<unknown> = Promise.resolve()
let lastBackupAt = 0
let lastWrittenUpdatedAt = 0
let pendingImport: {
  token: string
  data: LeafData
  fileName: string
  createdAt: number
} | null = null

function dataDirectory(): string {
  return app.getPath('userData')
}

export function dataFilePath(): string {
  return path.join(dataDirectory(), 'leaf-data.json')
}

function backupFilePath(): string {
  return path.join(dataDirectory(), 'leaf-data.backup.json')
}

function backupsDirectory(): string {
  return path.join(dataDirectory(), 'backups')
}

async function ensureDirectory(directory: string): Promise<void> {
  await fsp.mkdir(directory, { recursive: true })
}

async function readJsonFile(filePath: string): Promise<unknown> {
  const stat = await fsp.stat(filePath)
  if (!stat.isFile()) throw new Error('The data path is not a file.')
  if (stat.size > MAX_FILE_BYTES) throw new Error('The data file is too large.')
  const text = await fsp.readFile(filePath, 'utf8')
  return JSON.parse(text) as unknown
}

function readJsonFileSync(filePath: string): unknown {
  const stat = fs.statSync(filePath)
  if (!stat.isFile()) throw new Error('The data path is not a file.')
  if (stat.size > MAX_FILE_BYTES) throw new Error('The data file is too large.')
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown
}

function friendlyError(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Unknown error.'
}

function timestampForFile(date = new Date()): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours()
  )}${pad(date.getMinutes())}${pad(date.getSeconds())}`
}

function dataUpdatedAt(data: LeafData): number {
  const parsed = Date.parse(data.updatedAt)
  return Number.isFinite(parsed) ? parsed : 0
}

async function rotateBackup(): Promise<void> {
  if (Date.now() - lastBackupAt < BACKUP_INTERVAL_MS) return
  const main = dataFilePath()
  if (!fs.existsSync(main)) return
  try {
    // Never rotate a corrupt main file over a good backup.
    normalizeData(await readJsonFile(main))
    await fsp.copyFile(main, backupFilePath())
    lastBackupAt = Date.now()
  } catch {
    // A corrupt current file is handled by the recovery path instead.
  }
}

function rotateBackupSync(): void {
  if (Date.now() - lastBackupAt < BACKUP_INTERVAL_MS) return
  const main = dataFilePath()
  if (!fs.existsSync(main)) return
  try {
    normalizeData(readJsonFileSync(main))
    fs.copyFileSync(main, backupFilePath())
    lastBackupAt = Date.now()
  } catch {
    // Ignore. The normal save path remains available.
  }
}

async function writeDataToDisk(input: unknown, force = false): Promise<SaveResult> {
  try {
    const data = normalizeData(input)
    const revision = dataUpdatedAt(data)
    if (!force && revision <= lastWrittenUpdatedAt) {
      return { ok: true }
    }

    await ensureDirectory(dataDirectory())
    await rotateBackup()

    const serialized = JSON.stringify(data, null, 2)
    if (Buffer.byteLength(serialized, 'utf8') > MAX_FILE_BYTES) {
      throw new Error('The workspace has grown too large to save safely.')
    }

    const target = dataFilePath()
    const temporary = `${target}.tmp-${process.pid}-${randomUUID()}`
    const handle = await fsp.open(temporary, 'w')
    try {
      await handle.writeFile(serialized, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    await fsp.rename(temporary, target)
    lastWrittenUpdatedAt = revision
    return { ok: true }
  } catch (error) {
    return { ok: false, error: friendlyError(error) }
  }
}

export function saveData(input: unknown): Promise<SaveResult> {
  const write = pendingWrites.then(
    () => writeDataToDisk(input),
    () => writeDataToDisk(input)
  )
  pendingWrites = write.then(
    () => undefined,
    () => undefined
  )
  return write
}

export function saveDataSync(input: unknown): SaveResult {
  try {
    const data = normalizeData(input)
    const revision = dataUpdatedAt(data)
    if (revision <= lastWrittenUpdatedAt) return { ok: true }

    const directory = dataDirectory()
    fs.mkdirSync(directory, { recursive: true })
    rotateBackupSync()

    const serialized = JSON.stringify(data, null, 2)
    if (Buffer.byteLength(serialized, 'utf8') > MAX_FILE_BYTES) {
      throw new Error('The workspace has grown too large to save safely.')
    }

    const target = dataFilePath()
    const temporary = `${target}.tmp-${process.pid}-${randomUUID()}`
    fs.writeFileSync(temporary, serialized, 'utf8')
    fs.renameSync(temporary, target)
    lastWrittenUpdatedAt = revision
    return { ok: true }
  } catch (error) {
    return { ok: false, error: friendlyError(error) }
  }
}

export async function loadData(): Promise<LoadResult> {
  const dataPath = dataFilePath()
  const warnings: LoadWarning[] = []

  try {
    await ensureDirectory(dataDirectory())
  } catch {
    // The individual read/write operations will surface a useful error.
  }

  if (fs.existsSync(dataPath)) {
    try {
      const data = normalizeData(await readJsonFile(dataPath))
      lastWrittenUpdatedAt = dataUpdatedAt(data)
      return { data, warnings, dataPath }
    } catch {
      let recovered: LeafData | null = null
      if (fs.existsSync(backupFilePath())) {
        try {
          recovered = normalizeData(await readJsonFile(backupFilePath()))
        } catch {
          recovered = null
        }
      }

      let corruptPath: string | undefined
      try {
        corruptPath = path.join(
          dataDirectory(),
          `leaf-data.corrupt-${timestampForFile()}-${randomUUID().slice(0, 8)}.json`
        )
        await fsp.rename(dataPath, corruptPath)
      } catch {
        corruptPath = undefined
      }

      if (corruptPath) warnings.push({ code: 'corrupt-data-preserved', detail: corruptPath })
      if (recovered) {
        warnings.push({ code: 'recovered-from-backup', detail: backupFilePath() })
        lastWrittenUpdatedAt = dataUpdatedAt(recovered)
        return { data: recovered, warnings, dataPath, recoveredFromBackup: true }
      }

      return { data: createEmptyData(), warnings, dataPath }
    }
  }

  // A missing main file with a valid backup is recoverable.
  if (fs.existsSync(backupFilePath())) {
    try {
      const data = normalizeData(await readJsonFile(backupFilePath()))
      warnings.push({ code: 'recovered-from-backup', detail: backupFilePath() })
      lastWrittenUpdatedAt = dataUpdatedAt(data)
      return { data, warnings, dataPath, recoveredFromBackup: true }
    } catch {
      // Ignore an unreadable orphaned backup.
    }
  }

  return { data: createEmptyData(), warnings, dataPath }
}

export function readSettingsSync(): Settings | null {
  const candidates = [dataFilePath(), backupFilePath()]
  for (const candidate of candidates) {
    try {
      if (!fs.existsSync(candidate)) continue
      return normalizeData(readJsonFileSync(candidate)).settings
    } catch {
      // Try the next candidate.
    }
  }
  return null
}

export async function exportData(input: unknown, parent: BrowserWindow | null): Promise<ExportResult> {
  try {
    const data = normalizeData(input)
    const defaultName = `leaf-backup-${new Date().toISOString().slice(0, 10)}.json`
    const options: Electron.SaveDialogOptions = {
      title: 'Export Leaf backup',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'Leaf backup', extensions: ['json'] }]
    }
    const result = parent
      ? await dialog.showSaveDialog(parent, options)
      : await dialog.showSaveDialog(options)
    if (result.canceled || !result.filePath) return { canceled: true }

    const serialized = JSON.stringify(makeBackupFile(data), null, 2)
    await fsp.writeFile(result.filePath, serialized, 'utf8')
    return { canceled: false, filePath: result.filePath }
  } catch (error) {
    return { canceled: false, error: friendlyError(error) }
  }
}

export async function beginImport(parent: BrowserWindow | null): Promise<ImportResult> {
  try {
    const options: Electron.OpenDialogOptions = {
      title: 'Import Leaf backup',
      properties: ['openFile'],
      filters: [{ name: 'Leaf backup', extensions: ['json'] }]
    }
    const result = parent
      ? await dialog.showOpenDialog(parent, options)
      : await dialog.showOpenDialog(options)
    if (result.canceled || result.filePaths.length === 0) return { canceled: true }

    const filePath = result.filePaths[0]
    const stat = await fsp.stat(filePath)
    if (!stat.isFile()) throw new Error('The selected path is not a file.')
    if (stat.size > MAX_FILE_BYTES) throw new Error('The selected file is too large.')

    const text = await fsp.readFile(filePath, 'utf8')
    let parsed: unknown
    try {
      parsed = JSON.parse(text) as unknown
    } catch {
      throw new Error('The selected file is not valid JSON.')
    }

    const data = normalizeData(parsed, { dropActiveTimer: true })
    const summary = summarizeData(data)
    if (pendingImport && Date.now() - pendingImport.createdAt > PENDING_IMPORT_TTL_MS) {
      pendingImport = null
    }

    const token = randomUUID()
    pendingImport = { token, data, fileName: path.basename(filePath), createdAt: Date.now() }
    const pending: ImportPending = {
      token,
      fileName: path.basename(filePath),
      ...summary
    }
    return { canceled: false, pending }
  } catch (error) {
    return { canceled: false, error: friendlyError(error) }
  }
}

export async function commitImport(token: string): Promise<CommitImportResult> {
  if (!pendingImport) {
    return { ok: false, error: 'The import request has expired. Please choose the file again.' }
  }
  if (Date.now() - pendingImport.createdAt > PENDING_IMPORT_TTL_MS) {
    pendingImport = null
    return { ok: false, error: 'The import request has expired. Please choose the file again.' }
  }
  if (pendingImport.token !== token) {
    return { ok: false, error: 'Invalid import request. Please choose the file again.' }
  }

  const imported = pendingImport.data
  const now = new Date().toISOString()
  const stamped: LeafData = {
    ...imported,
    updatedAt: now
  }

  try {
    await pendingWrites
    await ensureDirectory(backupsDirectory())

    let backupPath: string | undefined
    if (fs.existsSync(dataFilePath())) {
      backupPath = path.join(
        backupsDirectory(),
        `pre-import-${timestampForFile()}-${randomUUID().slice(0, 8)}.json`
      )
      await fsp.copyFile(dataFilePath(), backupPath)
    }

    const write = await writeDataToDisk(stamped, true)
    if (!write.ok) throw new Error(write.error ?? 'Could not write the imported data.')

    pendingImport = null
    return { ok: true, data: stamped, backupPath }
  } catch (error) {
    return { ok: false, error: friendlyError(error) }
  }
}

export function cancelImport(token: string): void {
  if (pendingImport && pendingImport.token === token) pendingImport = null
}

export function getDataPath(): string {
  return dataFilePath()
}

export function resetStorageStateForTests(): void {
  pendingWrites = Promise.resolve()
  lastBackupAt = 0
  lastWrittenUpdatedAt = 0
  pendingImport = null
}
