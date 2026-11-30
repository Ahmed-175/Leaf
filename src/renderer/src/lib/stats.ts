import type { LeafData, ProgressInfo } from '@shared/types'
import type { TranslationKey } from './i18n'
import { computeProgress } from './data'
import { addDays, dayKey, startOfDay } from './format'
import { displayElapsedFor } from './timer'

export interface DayBucket {
  key: string
  date: Date
  ms: number
}

export interface RootProgress {
  id: string
  title: string
  percent: number
  completed: number
  total: number
}

export interface Motivation {
  key: TranslationKey
  count?: number
  ms?: number
}

export interface Stats {
  todayMs: number
  weekMs: number
  completedToday: number
  activity: DayBucket[]
  roots: RootProgress[]
  overall: ProgressInfo
  motivation: Motivation
}

function addInterval(
  index: Map<string, DayBucket>,
  startMs: number,
  endMs: number,
  durationMs: number
): void {
  if (durationMs <= 0) return
  const start = Math.min(startMs, endMs)
  const end = Math.max(startMs, endMs)
  if (end - start <= 0) {
    const bucket = index.get(dayKey(start))
    if (bucket) bucket.ms += durationMs
    return
  }
  const span = end - start
  let cursor = new Date(start)

  while (cursor.getTime() < end) {
    const dayStart = startOfDay(cursor)
    const nextDay = addDays(dayStart, 1)
    const overlapStart = Math.max(start, dayStart.getTime())
    const overlapEnd = Math.min(end, nextDay.getTime())
    if (overlapEnd > overlapStart) {
      const bucket = index.get(dayKey(dayStart))
      if (bucket) bucket.ms += durationMs * ((overlapEnd - overlapStart) / span)
    }
    cursor = nextDay
  }
}

export function computeStats(data: LeafData, nowMs = Date.now()): Stats {
  const progress = computeProgress(data)
  const today = startOfDay(nowMs)
  const activity: DayBucket[] = []
  const index = new Map<string, DayBucket>()

  for (let offset = 13; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset)
    const key = dayKey(date)
    const bucket: DayBucket = { key, date, ms: 0 }
    activity.push(bucket)
    index.set(key, bucket)
  }

  for (const node of Object.values(data.nodes)) {
    for (const session of node.sessions) {
      const started = Date.parse(session.startedAt)
      const ended = Date.parse(session.endedAt)
      if (!Number.isFinite(started) || !Number.isFinite(ended)) continue
      addInterval(index, started, ended, session.durationMs)
    }
  }

  if (data.activeTimer) {
    const started = data.activeTimer.sessionStartedAt
    const elapsed = displayElapsedFor(data.activeTimer, nowMs)
    if (elapsed > 0) addInterval(index, started, nowMs, elapsed)
  }

  const todayKey = dayKey(today)
  const todayMs = index.get(todayKey)?.ms ?? 0
  const weekMs = activity.slice(-7).reduce((total, bucket) => total + bucket.ms, 0)

  let completedToday = 0
  for (const node of Object.values(data.nodes)) {
    if (node.childIds.length > 0 || !node.completedAt) continue
    if (dayKey(node.completedAt) === todayKey) completedToday += 1
  }

  const roots: RootProgress[] = []
  let overallCompleted = 0
  let overallTotal = 0
  for (const id of data.rootIds) {
    const node = data.nodes[id]
    if (!node) continue
    const info = progress[id] ?? { total: 0, completed: 0, percent: 0 }
    roots.push({
      id,
      title: node.title,
      percent: info.percent,
      completed: info.completed,
      total: info.total
    })
    overallCompleted += info.completed
    overallTotal += info.total
  }

  const overall: ProgressInfo = {
    total: overallTotal,
    completed: overallCompleted,
    percent: overallTotal > 0 ? Math.round((overallCompleted / overallTotal) * 100) : 0
  }

  let motivation: Motivation
  if (data.rootIds.length === 0) {
    motivation = { key: 'motivationEmpty' }
  } else if (overallTotal > 0 && overallCompleted === overallTotal) {
    motivation = { key: 'motivationAllDone' }
  } else if (completedToday > 0 && todayMs > 0) {
    motivation = { key: 'motivationBoth', count: completedToday, ms: todayMs }
  } else if (completedToday > 0) {
    motivation = { key: 'motivationCompleted', count: completedToday }
  } else if (todayMs > 0) {
    motivation = { key: 'motivationFocus', ms: todayMs }
  } else {
    motivation = { key: 'motivationQuiet' }
  }

  return {
    todayMs,
    weekMs,
    completedToday,
    activity,
    roots,
    overall,
    motivation
  }
}
