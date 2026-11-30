import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import type { TimerMode } from '@shared/types'
import { useApp } from '../store/AppContext'
import { formatClock } from '../lib/format'
import { displayElapsedFor, elapsedFor, remainingFor, timerPercent } from '../lib/timer'
import { useNow } from '../lib/useNow'
import {
  ArrowUpRightIcon,
  HourglassIcon,
  PauseIcon,
  PlayIcon,
  StopIcon,
  TimerIcon
} from './Icon'

interface TimerPanelProps {
  nodeId?: string | null
}

const PRESETS = [15, 25, 45, 60]

export function TimerPanel({ nodeId = null }: TimerPanelProps): JSX.Element {
  const {
    data,
    t,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    navigate,
    pushToast
  } = useApp()
  const [mode, setMode] = useState<TimerMode>('stopwatch')
  const [minutesInput, setMinutesInput] = useState(String(data.settings.countdownMinutes))
  const timer = data.activeTimer
  const now = useNow(timer?.running ? 500 : 5000)

  useEffect(() => {
    setMode('stopwatch')
    setMinutesInput(String(data.settings.countdownMinutes))
    // Reset controls when a different node is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId])

  const activeNode = timer ? data.nodes[timer.nodeId] : null
  const belongsHere = Boolean(timer && activeNode && timer.nodeId === nodeId)
  const belongsElsewhere = Boolean(timer && activeNode && nodeId && timer.nodeId !== nodeId)

  const idlePanel = (): JSX.Element => (
    <div className="timer-surface p-4">
      <div className="flex items-center justify-between border-b border-[rgb(var(--timer-line))] pb-3">
        <div className="flex items-center gap-2">
          <TimerIcon size={14} className="timer-muted" />
          <span className="text-[0.66rem] font-medium uppercase tracking-[0.14em] timer-muted">
            {t('focusTimer')}
          </span>
        </div>
        <span className="text-[0.6rem] timer-muted">{t('timerIdle')}</span>
      </div>
      <div className="py-7 text-center">
        <div className="mono-number text-[2.1rem] tracking-[-0.04em] opacity-25">00:00:00</div>
        <p className="mx-auto mt-2 max-w-[14rem] text-[0.7rem] leading-relaxed timer-muted">
          {nodeId ? t('selectNodeToFocus') : t('timerIdle')}
        </p>
      </div>
    </div>
  )

  if (timer && activeNode && !belongsHere) {
    if (!belongsElsewhere && nodeId) return idlePanel()
    return (
      <div className="timer-surface p-4">
        <div className="flex items-center justify-between border-b border-[rgb(var(--timer-line))] pb-3">
          <div className="flex items-center gap-2">
            <TimerIcon size={14} className="timer-muted" />
            <span className="text-[0.66rem] font-medium uppercase tracking-[0.14em] timer-muted">
              {t('activeTimer')}
            </span>
          </div>
          <span className="h-1.5 w-1.5 rounded-full bg-[rgb(var(--timer-ink))] animate-soft-pulse" />
        </div>
        <p className="mt-4 text-[0.75rem] leading-relaxed">
          {t('timerOther', { title: activeNode.title })}
        </p>
        <div className="mono-number mt-4 text-[1.8rem] tracking-[-0.04em]">
          {formatClock(displayElapsedFor(timer, now))}
        </div>
        <button
          type="button"
          className="timer-btn mt-4 w-full"
          onClick={() => navigate(activeNode.id)}
        >
          <ArrowUpRightIcon size={14} />
          {t('viewTimer')}
        </button>
      </div>
    )
  }

  if (timer && activeNode && belongsHere) {
    const elapsed = elapsedFor(timer, now)
    const remaining = remainingFor(timer, now)
    const percent = timerPercent(timer, now)
    return (
      <div className="timer-surface p-4">
        <div className="flex items-center justify-between border-b border-[rgb(var(--timer-line))] pb-3">
          <div className="flex items-center gap-2">
            {timer.mode === 'countdown' ? (
              <HourglassIcon size={14} className="timer-muted" />
            ) : (
              <TimerIcon size={14} className="timer-muted" />
            )}
            <span className="text-[0.66rem] font-medium uppercase tracking-[0.14em] timer-muted">
              {timer.mode === 'countdown' ? t('countdown') : t('stopwatch')}
            </span>
          </div>
          <span className="flex items-center gap-1.5 text-[0.6rem] timer-muted">
            <span
              className={`h-1.5 w-1.5 rounded-full bg-[rgb(var(--timer-ink))] ${
                timer.running ? 'animate-soft-pulse' : 'opacity-40'
              }`}
            />
            {timer.running ? t('running') : t('paused')}
          </span>
        </div>

        <div className="py-5 text-center">
          <div
            className="mono-number text-[2.7rem] font-medium leading-none tracking-[-0.055em]"
            role="timer"
            aria-live="off"
          >
            {formatClock(timer.mode === 'countdown' && remaining !== null ? remaining : elapsed)}
          </div>
          <div className="mt-2 text-[0.65rem] timer-muted">
            {timer.mode === 'countdown' && timer.targetMs
              ? `${formatClock(elapsed)} / ${formatClock(timer.targetMs)}`
              : activeNode.title}
          </div>
        </div>

        {timer.mode === 'countdown' ? (
          <div className="mb-4 h-px w-full overflow-hidden bg-[rgb(var(--timer-line))]">
            <div
              className="h-full bg-[rgb(var(--timer-ink))] transition-[width] duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="timer-btn timer-btn-primary"
            onClick={timer.running ? pauseTimer : resumeTimer}
          >
            {timer.running ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
            {timer.running ? t('pause') : t('resume')}
          </button>
          <button type="button" className="timer-btn timer-btn-danger" onClick={stopTimer}>
            <StopIcon size={14} />
            {t('stop')}
          </button>
        </div>
      </div>
    )
  }

  if (!nodeId) {
    return (
      <div className="timer-surface p-4">
        <div className="flex items-center justify-between border-b border-[rgb(var(--timer-line))] pb-3">
          <div className="flex items-center gap-2">
            <TimerIcon size={14} className="timer-muted" />
            <span className="text-[0.66rem] font-medium uppercase tracking-[0.14em] timer-muted">
              {t('focusTimer')}
            </span>
          </div>
          <span className="text-[0.6rem] timer-muted">{t('timerIdle')}</span>
        </div>
        <div className="py-8 text-center">
          <div className="mono-number text-[2.1rem] tracking-[-0.04em] opacity-25">00:00:00</div>
          <p className="mx-auto mt-3 max-w-[15rem] text-[0.7rem] leading-relaxed timer-muted">
            {t('selectNodeToFocus')}
          </p>
        </div>
      </div>
    )
  }

  const minutes = Number.parseInt(minutesInput, 10)
  const validMinutes = Number.isFinite(minutes) ? Math.min(720, Math.max(1, minutes)) : 0
  const start = (): void => {
    const target = mode === 'countdown' ? validMinutes * 60_000 : undefined
    if (!startTimer(nodeId, mode, target)) {
      pushToast(t('genericError'), 'error')
    }
  }

  return (
    <div className="timer-surface p-4">
      <div className="flex items-center justify-between border-b border-[rgb(var(--timer-line))] pb-3">
        <div className="flex items-center gap-2">
          <TimerIcon size={14} className="timer-muted" />
          <span className="text-[0.66rem] font-medium uppercase tracking-[0.14em] timer-muted">
            {t('focusTimer')}
          </span>
        </div>
        <span className="text-[0.6rem] timer-muted">{t('timerIdle')}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          className={`timer-btn ${mode === 'stopwatch' ? 'timer-btn-primary' : ''}`}
          onClick={() => setMode('stopwatch')}
          aria-pressed={mode === 'stopwatch'}
        >
          <TimerIcon size={14} />
          {t('stopwatch')}
        </button>
        <button
          type="button"
          className={`timer-btn ${mode === 'countdown' ? 'timer-btn-primary' : ''}`}
          onClick={() => setMode('countdown')}
          aria-pressed={mode === 'countdown'}
        >
          <HourglassIcon size={14} />
          {t('countdown')}
        </button>
      </div>

      {mode === 'countdown' ? (
        <div className="mt-4">
          <label className="mb-2 block text-[0.6rem] font-medium uppercase tracking-[0.14em] timer-muted">
            {t('focusLength')}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              className="mono-number w-20 border border-[rgb(var(--timer-line))] bg-transparent px-2.5 py-2 text-[0.8rem] text-[rgb(var(--timer-ink))] outline-none focus:border-[rgb(var(--timer-muted))]"
              min={1}
              max={720}
              value={minutesInput}
              onChange={(event) => setMinutesInput(event.target.value.replace(/[^0-9]/g, ''))}
              aria-label={t('minutes')}
            />
            <span className="text-[0.68rem] timer-muted">{t('minutes')}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`timer-btn h-7 px-2 text-[0.64rem] ${
                  validMinutes === preset ? 'border-[rgb(var(--timer-muted))]' : ''
                }`}
                onClick={() => setMinutesInput(String(preset))}
              >
                {preset} {t('minutesShort')}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        className="timer-btn timer-btn-primary mt-4 w-full"
        onClick={start}
        disabled={mode === 'countdown' && validMinutes <= 0}
      >
        <PlayIcon size={14} />
        {t('start')}
      </button>
    </div>
  )
}
