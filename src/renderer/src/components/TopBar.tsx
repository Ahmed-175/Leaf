import type { JSX } from 'react'
import { useApp } from '../store/AppContext'
import { elapsedFor } from '../lib/timer'
import { formatClock } from '../lib/format'
import { useNow } from '../lib/useNow'
import {
  GraphIcon,
  HourglassIcon,
  InboxIcon,
  LeafMark,
  ListTreeIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  TimerIcon
} from './Icon'

interface TopBarProps {
  onOpenSettings: () => void
  onOpenInbox: () => void
}

export function TopBar({ onOpenSettings, onOpenInbox }: TopBarProps): JSX.Element {
  const {
    data,
    view,
    setView,
    navigate,
    lang,
    t,
    updateSettings,
    saveStatus
  } = useApp()
  const timer = data.activeTimer
  const timerNode = timer ? data.nodes[timer.nodeId] : null
  const now = useNow(timer ? 1000 : 60_000)
  const inboxOpenCount = data.inboxIds.reduce((total, id) => {
    const node = data.nodes[id]
    return node && !node.completed ? total + 1 : total
  }, 0)

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-paper px-3 sm:px-5">
      <button
        type="button"
        className="flex h-9 items-center gap-2 rounded-sm px-1.5 text-ink transition-colors hover:bg-raised"
        onClick={() => navigate(null)}
        aria-label={t('workspace')}
      >
        <LeafMark size={19} />
        <span className="text-[0.94rem] font-semibold tracking-[-0.025em]">Leaf</span>
      </button>

      <div className="mx-1 h-5 w-px bg-line" aria-hidden="true" />

      <nav className="flex items-center gap-0.5" aria-label={t('workspace')}>
        <button
          type="button"
          className={`flex h-8 items-center gap-2 rounded-sm px-2.5 text-[0.72rem] font-medium tracking-[0.01em] transition-colors ${
            view === 'workspace'
              ? 'bg-ink text-paper'
              : 'text-muted hover:bg-raised hover:text-ink'
          }`}
          onClick={() => setView('workspace')}
          aria-pressed={view === 'workspace'}
        >
          <ListTreeIcon size={14} />
          <span className="hidden sm:inline">{t('workspace')}</span>
        </button>
        <button
          type="button"
          className={`flex h-8 items-center gap-2 rounded-sm px-2.5 text-[0.72rem] font-medium tracking-[0.01em] transition-colors ${
            view === 'graph'
              ? 'bg-ink text-paper'
              : 'text-muted hover:bg-raised hover:text-ink'
          }`}
          onClick={() => setView('graph')}
          aria-pressed={view === 'graph'}
        >
          <GraphIcon size={14} />
          <span className="hidden sm:inline">{t('graph')}</span>
        </button>
      </nav>

      <div className="mx-1 h-5 w-px bg-line" aria-hidden="true" />

      <button
        type="button"
        className="flex h-8 items-center gap-2 rounded-sm px-2.5 text-[0.72rem] font-medium tracking-[0.01em] text-muted transition-colors hover:bg-raised hover:text-ink"
        onClick={onOpenInbox}
        aria-label={t('inbox')}
        title={t('inbox')}
        data-testid="inbox-open"
      >
        <InboxIcon size={14} />
        <span className="hidden sm:inline">{t('inbox')}</span>
        {inboxOpenCount > 0 ? (
          <span className="mono-number flex h-4 min-w-4 items-center justify-center border border-line bg-surface px-1 text-[0.55rem] leading-none text-muted">
            {inboxOpenCount}
          </span>
        ) : null}
      </button>

      <div className="ms-auto flex min-w-0 items-center gap-1.5">
        {timer && timerNode ? (
          <button
            type="button"
            className="hidden h-8 max-w-[19rem] items-center gap-2 border border-line bg-surface px-2.5 text-[0.68rem] text-ink transition-colors hover:border-strong hover:bg-raised md:flex"
            onClick={() => navigate(timer.nodeId)}
            title={`${t('activeTimer')} · ${timerNode.title}`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full bg-ink ${
                timer.running ? 'animate-soft-pulse' : 'opacity-40'
              }`}
            />
            {timer.mode === 'countdown' ? (
              <HourglassIcon size={13} className="shrink-0 text-muted" />
            ) : (
              <TimerIcon size={13} className="shrink-0 text-muted" />
            )}
            <span className="min-w-0 truncate text-muted">{timerNode.title}</span>
            <span className="mono-number ms-auto shrink-0 tabular-nums">
              {formatClock(elapsedFor(timer, now))}
            </span>
          </button>
        ) : null}

        <div
          className="hidden items-center gap-1.5 px-1 text-[0.62rem] text-faint xl:flex"
          aria-live="polite"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              saveStatus === 'error'
                ? 'bg-danger'
                : saveStatus === 'saving'
                  ? 'animate-soft-pulse bg-ink'
                  : 'bg-faint'
            }`}
          />
          <span>
            {saveStatus === 'error'
              ? t('saveFailed')
              : saveStatus === 'saving'
                ? t('savingStatus')
                : t('savedStatus')}
          </span>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => updateSettings({ theme: data.settings.theme === 'dark' ? 'light' : 'dark' })}
          aria-label={t('toggleTheme')}
          title={t('toggleTheme')}
        >
          {data.settings.theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
        </button>

        <button
          type="button"
          className="btn btn-ghost h-8 min-w-8 px-2 text-[0.66rem] font-semibold tracking-[0.08em]"
          onClick={() => updateSettings({ language: lang === 'ar' ? 'en' : 'ar' })}
          aria-label={t('switchLanguage')}
          title={t('switchLanguage')}
        >
          {lang === 'ar' ? 'EN' : 'AR'}
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={onOpenSettings}
          aria-label={t('settings')}
          title={t('settings')}
        >
          <SettingsIcon size={16} />
        </button>
      </div>
    </header>
  )
}
