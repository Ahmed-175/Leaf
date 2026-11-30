import type { ActiveTimer } from '@shared/types'

export function elapsedFor(timer: ActiveTimer, now = Date.now()): number {
  const running = timer.running && timer.startedAt ? Math.max(0, now - timer.startedAt) : 0
  return Math.max(0, timer.accumulatedMs + running)
}

export function displayElapsedFor(timer: ActiveTimer, now = Date.now()): number {
  const elapsed = elapsedFor(timer, now)
  if (timer.mode === 'countdown' && timer.targetMs) return Math.min(elapsed, timer.targetMs)
  return elapsed
}

export function remainingFor(timer: ActiveTimer, now = Date.now()): number | null {
  if (timer.mode !== 'countdown' || !timer.targetMs) return null
  return Math.max(0, timer.targetMs - elapsedFor(timer, now))
}

export function timerPercent(timer: ActiveTimer, now = Date.now()): number {
  if (timer.mode !== 'countdown' || !timer.targetMs) return 0
  return Math.min(100, Math.max(0, (elapsedFor(timer, now) / timer.targetMs) * 100))
}
