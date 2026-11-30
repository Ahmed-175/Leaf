import { DEFAULT_SETTINGS } from './defaults'
import {
  ARABIC_FONTS,
  BACKUP_FORMAT,
  DATA_VERSION,
  ENGLISH_FONTS,
  LANGUAGES,
  THEMES,
  TIMER_MODES
} from './types'
import type {
  ActiveTimer,
  ArabicFont,
  BackupFile,
  EnglishFont,
  Language,
  LeafData,
  LeafNode,
  Settings,
  Theme,
  TimeSession,
  TimerMode
} from './types'

const MAX_NODES = 50_000
const MAX_TITLE = 500
const MAX_DESCRIPTION = 1_000_000
const MAX_COVER_LENGTH = 12_000_000
const MAX_SESSIONS = 200_000
const COVER_DATA_URL =
  /^data:image\/(?:png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/]+=*$/

export class DataValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DataValidationError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail(message: string): never {
  throw new DataValidationError(message)
}

function isOneOf<T extends string>(value: unknown, values: readonly T[]): value is T {
  return typeof value === 'string' && (values as readonly string[]).includes(value)
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 64 && Number.isFinite(Date.parse(value))
}

function isoOr(value: unknown, fallback: string): string {
  return validDate(value) ? new Date(value).toISOString() : fallback
}

function boundedInt(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

function stringArray(value: unknown, label: string): string[] {
  if (!Array.isArray(value)) fail(`${label} must be an array.`)
  const result: string[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (typeof item !== 'string' || item.length === 0 || item.length > 120) {
      fail(`${label} contains an invalid node reference.`)
    }
    if (seen.has(item)) fail(`${label} contains a duplicate node reference.`)
    seen.add(item)
    result.push(item)
  }
  return result
}

export function normalizeSettings(input: unknown): Settings {
  const source = isRecord(input) ? input : {}
  return {
    language: isOneOf<Language>(source.language, LANGUAGES) ? source.language : DEFAULT_SETTINGS.language,
    theme: isOneOf<Theme>(source.theme, THEMES) ? source.theme : DEFAULT_SETTINGS.theme,
    englishFont: isOneOf<EnglishFont>(source.englishFont, ENGLISH_FONTS)
      ? source.englishFont
      : DEFAULT_SETTINGS.englishFont,
    arabicFont: isOneOf<ArabicFont>(source.arabicFont, ARABIC_FONTS)
      ? source.arabicFont
      : DEFAULT_SETTINGS.arabicFont,
    englishFontSize: boundedInt(
      source.englishFontSize,
      DEFAULT_SETTINGS.englishFontSize,
      13,
      22
    ),
    arabicFontSize: boundedInt(source.arabicFontSize, DEFAULT_SETTINGS.arabicFontSize, 13, 22),
    countdownMinutes: boundedInt(
      source.countdownMinutes,
      DEFAULT_SETTINGS.countdownMinutes,
      1,
      720
    )
  }
}

function normalizeSession(input: unknown, nodeId: string): TimeSession {
  if (!isRecord(input)) fail(`Node "${nodeId}" has an invalid time session.`)
  if (typeof input.id !== 'string' || input.id.length === 0 || input.id.length > 120) {
    fail(`Node "${nodeId}" has a time session without a valid id.`)
  }
  if (!isOneOf<TimerMode>(input.mode, TIMER_MODES)) {
    fail(`Node "${nodeId}" has a time session with an invalid mode.`)
  }
  if (!validDate(input.startedAt) || !validDate(input.endedAt)) {
    fail(`Node "${nodeId}" has a time session with invalid dates.`)
  }
  const started = Date.parse(input.startedAt)
  const ended = Date.parse(input.endedAt)
  if (ended < started) fail(`Node "${nodeId}" has a time session that ends before it starts.`)
  const durationMs =
    typeof input.durationMs === 'number' && Number.isFinite(input.durationMs)
      ? Math.max(0, Math.round(input.durationMs))
      : 0
  if (durationMs > 0 && durationMs > ended - started + 5000) {
    fail(`Node "${nodeId}" has a time session with an impossible duration.`)
  }
  let targetMs: number | undefined
  if (input.targetMs !== undefined && input.targetMs !== null) {
    if (typeof input.targetMs !== 'number' || !Number.isFinite(input.targetMs) || input.targetMs <= 0) {
      fail(`Node "${nodeId}" has a time session with an invalid target duration.`)
    }
    targetMs = Math.round(input.targetMs)
  }
  return {
    id: input.id,
    mode: input.mode,
    startedAt: new Date(started).toISOString(),
    endedAt: new Date(ended).toISOString(),
    durationMs,
    ...(targetMs ? { targetMs } : {})
  }
}

function normalizeNode(
  input: unknown,
  id: string,
  now: string,
  sessionIds: Set<string>
): LeafNode {
  if (!isRecord(input)) fail(`Node "${id}" is not a valid object.`)
  if (typeof input.title !== 'string') fail(`Node "${id}" has an invalid title.`)
  const title = input.title.trim().slice(0, MAX_TITLE) || 'Untitled'
  if (typeof input.description !== 'string') fail(`Node "${id}" has an invalid description.`)
  if (input.description.length > MAX_DESCRIPTION) fail(`Node "${id}" has an oversized description.`)

  let coverImage: string | null = null
  if (input.coverImage !== null && input.coverImage !== undefined) {
    if (
      typeof input.coverImage !== 'string' ||
      input.coverImage.length > MAX_COVER_LENGTH ||
      !COVER_DATA_URL.test(input.coverImage)
    ) {
      fail(`Node "${id}" has an unsupported cover image.`)
    }
    coverImage = input.coverImage
  }

  if (typeof input.completed !== 'boolean') fail(`Node "${id}" has an invalid completion state.`)
  const createdAt = isoOr(input.createdAt, now)
  const updatedAt = isoOr(input.updatedAt, createdAt)
  const completedAt = input.completed
    ? isoOr(input.completedAt, updatedAt)
    : null

  const childIds = stringArray(input.childIds ?? [], `Node "${id}" children`)
  if (childIds.includes(id)) fail(`Node "${id}" cannot contain itself.`)

  if (!Array.isArray(input.sessions)) fail(`Node "${id}" has invalid time sessions.`)
  if (input.sessions.length > MAX_SESSIONS) fail(`Node "${id}" has too many time sessions.`)
  const sessions = input.sessions.map((session) => {
    const normalized = normalizeSession(session, id)
    if (sessionIds.has(normalized.id)) fail(`Duplicate time session id "${normalized.id}".`)
    sessionIds.add(normalized.id)
    return normalized
  })

  return {
    id,
    title,
    description: input.description,
    coverImage,
    completed: input.completed,
    completedAt,
    createdAt,
    updatedAt,
    childIds,
    sessions
  }
}

function normalizeActiveTimer(
  input: unknown,
  nodes: Record<string, LeafNode>,
  nowMs: number
): ActiveTimer | null {
  if (input === null || input === undefined) return null
  if (!isRecord(input)) return null
  if (typeof input.nodeId !== 'string' || !nodes[input.nodeId]) return null
  if (!isOneOf<TimerMode>(input.mode, TIMER_MODES)) return null
  if (typeof input.running !== 'boolean') return null
  const accumulatedMs =
    typeof input.accumulatedMs === 'number' && Number.isFinite(input.accumulatedMs)
      ? Math.max(0, Math.round(input.accumulatedMs))
      : 0
  let startedAt: number | null = null
  if (input.running) {
    if (
      typeof input.startedAt !== 'number' ||
      !Number.isFinite(input.startedAt) ||
      input.startedAt <= 0 ||
      input.startedAt > nowMs + 5_000
    ) {
      return null
    }
    startedAt = Math.round(input.startedAt)
  }
  const sessionStartedAt =
    typeof input.sessionStartedAt === 'number' && Number.isFinite(input.sessionStartedAt)
      ? Math.round(input.sessionStartedAt)
      : startedAt ?? nowMs
  if (sessionStartedAt <= 0 || sessionStartedAt > nowMs + 5_000) return null
  let targetMs: number | null = null
  if (input.mode === 'countdown') {
    if (typeof input.targetMs !== 'number' || !Number.isFinite(input.targetMs) || input.targetMs <= 0) {
      return null
    }
    targetMs = Math.round(input.targetMs)
  }
  return {
    nodeId: input.nodeId,
    mode: input.mode,
    running: input.running,
    startedAt,
    sessionStartedAt,
    accumulatedMs,
    targetMs
  }
}

export function unwrapBackup(input: unknown): unknown {
  if (!isRecord(input)) return input
  if ('format' in input || 'exportedAt' in input) {
    if (input.format !== BACKUP_FORMAT) fail('This is not a Leaf backup file.')
    if (input.version !== DATA_VERSION) fail(`Unsupported Leaf backup version: ${String(input.version)}.`)
    if (!('data' in input)) fail('The Leaf backup file is missing its data.')
    return input.data
  }
  return input
}

export function normalizeData(
  input: unknown,
  options: { dropActiveTimer?: boolean; now?: number } = {}
): LeafData {
  const raw = unwrapBackup(input)
  if (!isRecord(raw)) fail('The data is not a valid Leaf workspace.')
  if (raw.version !== DATA_VERSION) {
    fail(`Unsupported Leaf data version: ${String(raw.version)}.`)
  }
  if (!isRecord(raw.nodes)) fail('The workspace is missing its node data.')
  const entries = Object.entries(raw.nodes)
  if (entries.length > MAX_NODES) fail('The workspace contains too many nodes.')
  if (!Array.isArray(raw.rootIds)) fail('The workspace is missing its top-level nodes.')

  const nowMs = options.now ?? Date.now()
  const now = new Date(nowMs).toISOString()
  const createdAt = isoOr(raw.createdAt, now)
  const updatedAt = isoOr(raw.updatedAt, createdAt)
  const sessionIds = new Set<string>()
  const nodes: Record<string, LeafNode> = {}

  for (const [id, value] of entries) {
    if (id.length === 0 || id.length > 120) fail('The workspace contains an invalid node id.')
    if (isRecord(value) && value.id !== undefined && value.id !== id) {
      fail(`Node "${id}" has a mismatched id.`)
    }
    nodes[id] = normalizeNode(value, id, now, sessionIds)
  }

  const rootIds = stringArray(raw.rootIds, 'Top-level nodes')
  const inboxIds =
    raw.inboxIds === undefined || raw.inboxIds === null
      ? []
      : stringArray(raw.inboxIds, 'Inbox items')
  if (sessionIds.size > MAX_SESSIONS) fail('The workspace contains too many time sessions.')

  // Every node must be referenced exactly once, and every reference must resolve.
  // Inbox items are atomic nodes held outside the hierarchy until they are organized.
  const visited = new Set<string>()
  const stack = [...rootIds].reverse()
  while (stack.length > 0) {
    const id = stack.pop() as string
    const node = nodes[id]
    if (!node) fail(`A node reference points to a missing node: "${id}".`)
    if (visited.has(id)) fail(`Node "${id}" is referenced more than once.`)
    visited.add(id)
    for (let index = node.childIds.length - 1; index >= 0; index -= 1) {
      const childId = node.childIds[index]
      if (!nodes[childId]) fail(`Node "${id}" references a missing child: "${childId}".`)
      stack.push(childId)
    }
  }
  for (const id of inboxIds) {
    const node = nodes[id]
    if (!node) fail(`An inbox item points to a missing node: "${id}".`)
    if (visited.has(id)) fail(`Node "${id}" cannot be both in the inbox and the workspace.`)
    if (node.childIds.length > 0) fail(`Inbox item "${id}" cannot have child nodes.`)
    visited.add(id)
  }
  if (visited.size !== entries.length) {
    fail(`${entries.length - visited.size} node(s) are not connected to the workspace.`)
  }

  let activeTimer = normalizeActiveTimer(raw.activeTimer, nodes, nowMs)
  if (options.dropActiveTimer) activeTimer = null

  return {
    version: DATA_VERSION,
    createdAt,
    updatedAt,
    rootIds,
    inboxIds,
    nodes,
    activeTimer,
    settings: normalizeSettings(raw.settings)
  }
}

export function summarizeData(data: LeafData): {
  nodeCount: number
  atomicCount: number
  sessionCount: number
  rootCount: number
} {
  const nodes = Object.values(data.nodes)
  return {
    nodeCount: nodes.length,
    atomicCount: nodes.filter((node) => node.childIds.length === 0).length,
    sessionCount: nodes.reduce((total, node) => total + node.sessions.length, 0),
    rootCount: data.rootIds.length
  }
}

export function makeBackupFile(data: LeafData): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    data
  }
}
