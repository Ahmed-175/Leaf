export const DATA_VERSION = 1 as const
export const BACKUP_FORMAT = 'leaf-backup' as const

export const ENGLISH_FONTS = ['jetbrains-mono', 'cascadia-code', 'ibm-plex-sans'] as const
export const ARABIC_FONTS = ['ibm-plex-sans-arabic', 'tajawal'] as const
export const LANGUAGES = ['en', 'ar'] as const
export const THEMES = ['light', 'dark'] as const
export const TIMER_MODES = ['stopwatch', 'countdown'] as const

export type EnglishFont = (typeof ENGLISH_FONTS)[number]
export type ArabicFont = (typeof ARABIC_FONTS)[number]
export type Language = (typeof LANGUAGES)[number]
export type Theme = (typeof THEMES)[number]
export type TimerMode = (typeof TIMER_MODES)[number]

export interface ProgressInfo {
  total: number
  completed: number
  percent: number
}

export interface Settings {
  language: Language
  theme: Theme
  englishFont: EnglishFont
  arabicFont: ArabicFont
  englishFontSize: number
  arabicFontSize: number
  countdownMinutes: number
}

export interface TimeSession {
  id: string
  mode: TimerMode
  startedAt: string
  endedAt: string
  durationMs: number
  targetMs?: number
}

export interface LeafNode {
  id: string
  title: string
  description: string
  coverImage: string | null
  completed: boolean
  completedAt: string | null
  createdAt: string
  updatedAt: string
  childIds: string[]
  sessions: TimeSession[]
}

export interface ActiveTimer {
  nodeId: string
  mode: TimerMode
  running: boolean
  startedAt: number | null
  sessionStartedAt: number
  accumulatedMs: number
  targetMs: number | null
}

export interface LeafData {
  version: typeof DATA_VERSION
  createdAt: string
  updatedAt: string
  rootIds: string[]
  inboxIds: string[]
  nodes: Record<string, LeafNode>
  activeTimer: ActiveTimer | null
  settings: Settings
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  version: typeof DATA_VERSION
  exportedAt: string
  data: LeafData
}

export interface LoadWarning {
  code: 'recovered-from-backup' | 'corrupt-data-preserved'
  detail?: string
}

export interface LoadResult {
  data: LeafData
  warnings: LoadWarning[]
  dataPath: string
  recoveredFromBackup?: boolean
}

export interface SaveResult {
  ok: boolean
  error?: string
}

export interface ExportResult {
  canceled: boolean
  filePath?: string
  error?: string
}

export interface ImportPending {
  token: string
  fileName: string
  nodeCount: number
  atomicCount: number
  sessionCount: number
  rootCount: number
}

export type ImportResult =
  | { canceled: true }
  | { canceled: false; error: string }
  | { canceled: false; pending: ImportPending }

export interface CommitImportResult {
  ok: boolean
  error?: string
  data?: LeafData
  backupPath?: string
}

export interface LeafApi {
  load: () => Promise<LoadResult>
  save: (data: unknown) => Promise<SaveResult>
  saveSync: (data: unknown) => SaveResult
  exportData: (data: unknown) => Promise<ExportResult>
  importData: () => Promise<ImportResult>
  commitImport: (token: string) => Promise<CommitImportResult>
  cancelImport: (token: string) => Promise<void>
  getDataPath: () => Promise<string>
}
