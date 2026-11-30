import type { JSX } from 'react'
import {
  completionColor,
  nodePath,
  progressColorStyle,
  sortedSessions
} from '../lib/data'
import { formatClock, formatCompactDuration } from '../lib/format'
import { countLabel } from '../lib/i18n'
import { noteSnippet } from '../lib/sanitize'
import { useApp } from '../store/AppContext'
import { elapsedFor } from '../lib/timer'
import { useNow } from '../lib/useNow'
import {
  ArrowUpRightIcon,
  CheckIcon,
  CircleIcon,
  ClockIcon,
  FolderIcon,
  NodeIcon,
  TimerIcon,
  XIcon
} from './Icon'
import { ProgressBar } from './ui/Progress'

interface NodeInspectorProps {
  nodeId: string | null
  onClose: () => void
}

export function NodeInspector({ nodeId, onClose }: NodeInspectorProps): JSX.Element | null {
  const { data, progress, timeTotals, lang, t, navigate } = useApp()
  const node = nodeId ? data.nodes[nodeId] : null
  const timer = data.activeTimer
  const isTimerNode = Boolean(timer && node && timer.nodeId === node.id)
  const now = useNow(isTimerNode ? 1000 : 60_000)

  if (!node) return null

  const info = progress[node.id] ?? { total: 0, completed: 0, percent: 0 }
  const time = timeTotals[node.id] ?? { direct: 0, total: 0 }
  const atomic = node.childIds.length === 0
  const snippet = noteSnippet(node.description)
  const path = nodePath(data, node.id)
    .slice(0, -1)
    .map((entry) => entry.title)
  const recent = sortedSessions(node).slice(0, 4)

  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-s border-line bg-paper">
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-3.5">
        <div className="min-w-0">
          <div className="meta-label">{t('nodeDetails')}</div>
          <div className="mt-1 truncate text-[0.62rem] text-faint" title={path.join(' / ')}>
            {path.length > 0 ? path.join(' / ') : t('topLevel')}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-icon -me-1 -mt-1"
          onClick={onClose}
          aria-label={t('close')}
          title={t('close')}
        >
          <XIcon size={15} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-4 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 border px-1.5 py-0.5 text-[0.56rem] font-medium uppercase tracking-[0.08em]"
              style={{
                borderColor: completionColor(info.percent),
                color: completionColor(info.percent)
              }}
            >
              {atomic ? (
                node.completed ? (
                  <CheckIcon size={10} />
                ) : (
                  <CircleIcon size={10} />
                )
              ) : (
                <FolderIcon size={10} />
              )}
              {atomic
                ? node.completed
                  ? t('completed')
                  : t('incomplete')
                : t('percentComplete', { percent: info.percent })}
            </span>
            {isTimerNode && timer ? (
              <span className="inline-flex items-center gap-1 border border-line px-1.5 py-0.5 text-[0.56rem] uppercase tracking-[0.08em] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-ink animate-soft-pulse" />
                {formatClock(elapsedFor(timer, now))}
              </span>
            ) : null}
          </div>

          <h2 className="node-title mt-2.5 text-[1.15rem] font-semibold leading-tight tracking-[-0.025em]">
            {node.title}
          </h2>

          <div className="mt-4">
            <div className="flex items-center justify-between text-[0.62rem] text-muted">
              <span>{t('progress')}</span>
              <span className="mono-number">{info.percent}%</span>
            </div>
            <div className="mt-2" style={progressColorStyle(info.percent)}>
              <ProgressBar
                percent={info.percent}
                tone="completion"
                label={t('progressOf', { done: info.completed, total: info.total })}
              />
            </div>
            <div className="mt-1.5 text-[0.58rem] text-faint">
              {t('progressOf', { done: info.completed, total: info.total })}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-px border border-line bg-line">
            <div className="bg-surface px-2.5 py-2">
              <div className="meta-label">{t('totalTime')}</div>
              <div className="mono-number mt-1 text-[0.74rem]">
                {formatCompactDuration(time.total, lang)}
              </div>
            </div>
            <div className="bg-surface px-2.5 py-2">
              <div className="meta-label">{t('directTime')}</div>
              <div className="mono-number mt-1 text-[0.74rem]">
                {formatCompactDuration(time.direct, lang)}
              </div>
            </div>
            <div className="bg-surface px-2.5 py-2">
              <div className="meta-label">{t('children')}</div>
              <div className="mt-1 text-[0.68rem]">
                {atomic ? t('atomicNode') : countLabel(node.childIds.length, lang, 'children')}
              </div>
            </div>
            <div className="bg-surface px-2.5 py-2">
              <div className="meta-label">{t('sessions')}</div>
              <div className="mono-number mt-1 text-[0.74rem]">{node.sessions.length}</div>
            </div>
          </div>

          <div className="mt-5">
            <div className="meta-label">{t('notes')}</div>
            {snippet ? (
              <p className="mt-2 text-[0.72rem] leading-relaxed text-muted">{snippet}</p>
            ) : (
              <p className="mt-2 text-[0.72rem] italic leading-relaxed text-faint">
                {t('noDescription')}
              </p>
            )}
          </div>

          {recent.length > 0 ? (
            <div className="mt-5">
              <div className="flex items-center gap-2">
                <ClockIcon size={13} className="text-muted" />
                <div className="meta-label">{t('recentSessions')}</div>
              </div>
              <div className="mt-2 space-y-2 border-t border-line pt-2">
                {recent.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between gap-3 text-[0.62rem]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 text-muted">
                      {session.mode === 'countdown' ? (
                        <TimerIcon size={11} />
                      ) : (
                        <NodeIcon size={11} />
                      )}
                      <span className="mono-number truncate">
                        {new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB', {
                          day: 'numeric',
                          month: 'short'
                        }).format(new Date(session.endedAt))}
                      </span>
                    </span>
                    <span className="mono-number shrink-0 text-ink">
                      {formatClock(session.durationMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="shrink-0 border-t border-line p-3">
        <button
          type="button"
          className="btn btn-primary w-full"
          onClick={() => navigate(node.id)}
        >
          <ArrowUpRightIcon size={14} />
          {t('openInWorkspace')}
        </button>
      </div>
    </aside>
  )
}
