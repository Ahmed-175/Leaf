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

export interface HeatDay {
  key: string
  date: Date
  ms: number
  sessions: number
}

export interface YearActivity {
  year: number
  days: HeatDay[]
  totalMs: number
  activeDays: number
  maxMs: number
}

export type HeatLevel = 0 | 1 | 2 | 3 | 4

const HOUR_MS = 3_600_000

/** Absolute thresholds keep the scale stable as the year grows. */
export function heatLevel(ms: number): HeatLevel {
  if (!(ms > 0)) return 0
  if (ms < HOUR_MS) return 1
  if (ms < 2 * HOUR_MS) return 2
  if (ms < 4 * HOUR_MS) return 3
  return 4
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

function addHeatInterval(
  index: Map<string, HeatDay>,
  startMs: number,
  endMs: number,
  durationMs: number,
  minMs: number,
  maxMs: number
): void {
  if (!(durationMs > 0)) return
  const start = Math.min(startMs, endMs)
  const end = Math.max(startMs, endMs)
  if (end - start <= 0) {
    const bucket = index.get(dayKey(start))
    if (bucket) {
      bucket.ms += durationMs
      bucket.sessions += 1
    }
    return
  }
  // Keep the full span so a session that crosses the year boundary is still
  // split proportionally, but only walk the portion inside the selected year.
  const span = end - start
  const rangeStart = Math.max(start, minMs)
  const rangeEnd = Math.min(end, maxMs)
  if (rangeEnd <= rangeStart) return
  let cursor = new Date(rangeStart)
  while (cursor.getTime() < rangeEnd) {
    const dayStart = startOfDay(cursor)
    const nextDay = addDays(dayStart, 1)
    const overlapStart = Math.max(start, dayStart.getTime())
    const overlapEnd = Math.min(end, nextDay.getTime())
    if (overlapEnd > overlapStart) {
      const bucket = index.get(dayKey(dayStart))
      if (bucket) {
        bucket.ms += durationMs * ((overlapEnd - overlapStart) / span)
        bucket.sessions += 1
      }
    }
    cursor = nextDay
  }
}

/**
 * Total focus time for every calendar day of a year. Session time is split
 * across midnight boundaries with the same proportional model used by the
 * existing stats, and time from the active timer is included as it accrues.
 */
export function computeYearActivity(
  data: LeafData,
  year: number,
  nowMs = Date.now()
): YearActivity {
  const first = new Date(year, 0, 1)
  const last = new Date(year + 1, 0, 1)
  const yearStartMs = first.getTime()
  const yearEndMs = last.getTime()
  const days: HeatDay[] = []
  const index = new Map<string, HeatDay>()

  for (let cursor = first; cursor.getTime() < yearEndMs; cursor = addDays(cursor, 1)) {
    const day: HeatDay = {
      key: dayKey(cursor),
      date: new Date(cursor),
      ms: 0,
      sessions: 0
    }
    days.push(day)
    index.set(day.key, day)
  }

  for (const node of Object.values(data.nodes)) {
    for (const session of node.sessions) {
      const started = Date.parse(session.startedAt)
      const ended = Date.parse(session.endedAt)
      if (!Number.isFinite(started) || !Number.isFinite(ended)) continue
      addHeatInterval(index, started, ended, session.durationMs, yearStartMs, yearEndMs)
    }
  }

  if (data.activeTimer) {
    const started = data.activeTimer.sessionStartedAt
    const elapsed = displayElapsedFor(data.activeTimer, nowMs)
    if (elapsed > 0 && Number.isFinite(started)) {
      addHeatInterval(index, started, nowMs, elapsed, yearStartMs, yearEndMs)
    }
  }

  let totalMs = 0
  let activeDays = 0
  let maxMs = 0
  for (const day of days) {
    if (day.ms > 0) {
      totalMs += day.ms
      activeDays += 1
    }
    if (day.ms > maxMs) maxMs = day.ms
  }

  return { year, days, totalMs, activeDays, maxMs }
}

/**
 * Contiguous years from the oldest recorded session through the current year.
 * The current year is always present so the heatmap has a stable entry point.
 */
export function availableActivityYears(data: LeafData, nowMs = Date.now()): number[] {
  const currentYear = new Date(nowMs).getFullYear()
  let earliest = currentYear

  const consider = (value: number): void => {
    if (!Number.isFinite(value)) return
    const year = new Date(value).getFullYear()
    if (year < earliest) earliest = year
  }

  for (const node of Object.values(data.nodes)) {
    for (const session of node.sessions) {
      consider(Date.parse(session.startedAt))
      consider(Date.parse(session.endedAt))
    }
  }
  if (data.activeTimer) consider(data.activeTimer.sessionStartedAt)

  // Avoid building an enormous list if a malformed session has an absurd date.
  const firstYear = Math.max(earliest, currentYear - 100, 1970)
  const years: number[] = []
  for (let year = firstYear; year <= currentYear; year += 1) years.push(year)
  return years
}
