import type { JSX } from 'react'
import { completionColor, parentMap, progressColorStyle, sortedSessions } from '../lib/data'
import { formatClock, formatCompactDuration, formatDate, formatTime } from '../lib/format'
import { countLabel } from '../lib/i18n'
import { isNoteEmpty, sanitizeNote } from '../lib/sanitize'
import { useApp } from '../store/AppContext'
import {
  ArrowLeftIcon,
  CheckIcon,
  CircleIcon,
  ClockIcon,
  HourglassIcon,
  MoveIcon,
  PencilIcon,
  PlusIcon,
  TimerIcon,
  TrashIcon
} from './Icon'
import { Breadcrumbs } from './Breadcrumbs'
import { NodeList } from './NodeList'
import { TimerPanel } from './TimerPanel'
import { Menu } from './ui/Menu'
import type { MenuItem } from './ui/Menu'
import { ProgressBar } from './ui/Progress'

interface FocusedNodeProps {
  nodeId: string
  onEdit: (nodeId: string) => void
  onAddChild: (parentId: string) => void
  onMove: (nodeId: string) => void
  onDelete: (nodeId: string) => void
  onEditNotes: (nodeId: string) => void
}

export function FocusedNode({
  nodeId,
  onEdit,
  onAddChild,
  onMove,
  onDelete,
  onEditNotes
}: FocusedNodeProps): JSX.Element | null {
  const {
    data,
    progress,
    timeTotals,
    lang,
    t,
    navigate,
    toggleComplete,
    deleteSession
  } = useApp()
  const node = data.nodes[nodeId]
  if (!node) return null

  const info = progress[node.id] ?? { total: 0, completed: 0, percent: 0 }
  const time = timeTotals[node.id] ?? { direct: 0, total: 0 }
  const atomic = node.childIds.length === 0
  const parentId = parentMap(data)[node.id] ?? null
  const descendantTime = Math.max(0, time.total - time.direct)
  const sessions = sortedSessions(node).slice(0, 8)
  const hasNotes = !isNoteEmpty(node.description)
  const safeNotes = hasNotes ? sanitizeNote(node.description) : ''

  const menuItems: MenuItem[] = [
    {
      label: t('move'),
      icon: <MoveIcon size={14} />,
      onSelect: () => onMove(node.id)
    },
    {
      label: t('delete'),
      icon: <TrashIcon size={14} />,
      danger: true,
      separated: true,
      onSelect: () => onDelete(node.id)
    }
  ]

  return (
    <div className="h-full overflow-y-auto">
      <div className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex h-11 w-full max-w-[1400px] items-center gap-2 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            className="btn btn-ghost h-7 shrink-0 px-2 text-[0.68rem]"
            onClick={() => navigate(parentId)}
          >
            <ArrowLeftIcon size={14} className="flip-rtl" />
            <span className="hidden sm:inline">{t('back')}</span>
          </button>
          <div className="mx-1 h-4 w-px shrink-0 bg-line" aria-hidden="true" />
          <Breadcrumbs nodeId={node.id} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1400px] px-4 pb-14 pt-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px] xl:gap-8">
          <div className="min-w-0 space-y-6">
            <section>
              {node.coverImage ? (
                <div className="mb-6 overflow-hidden border border-line">
                  <img
                    src={node.coverImage}
                    alt={node.title}
                    className="h-[210px] w-full object-cover sm:h-[270px]"
                  />
                </div>
              ) : null}

              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                <div className="min-w-0 max-w-3xl">
                  <div className="mb-2.5 flex flex-wrap items-center gap-2">
                    <span className="meta-label">{atomic ? t('atomicNode') : t('parentNode')}</span>
                    <span
                      className="inline-flex items-center gap-1 border px-1.5 py-0.5 text-[0.58rem] font-medium uppercase tracking-[0.08em]"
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
                      ) : null}
                      {atomic
                        ? node.completed
                          ? t('completed')
                          : t('incomplete')
                        : t('percentComplete', { percent: info.percent })}
                    </span>
                  </div>
                  <h1 className="node-title text-[clamp(1.65rem,3vw,2.35rem)] font-semibold leading-[1.12] tracking-[-0.035em]">
                    {node.title}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {atomic ? (
                    <button
                      type="button"
                      className={`btn ${node.completed ? '' : 'btn-primary'}`}
                      onClick={() => toggleComplete(node.id)}
                    >
                      {node.completed ? <CircleIcon size={14} /> : <CheckIcon size={14} />}
                      {node.completed ? t('markIncomplete') : t('markComplete')}
                    </button>
                  ) : null}
                  <button type="button" className="btn" onClick={() => onEdit(node.id)}>
                    <PencilIcon size={14} />
                    {t('edit')}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onAddChild(node.id)}
                  >
                    <PlusIcon size={14} />
                    {t('addChild')}
                  </button>
                  <Menu label={t('nodeActions')} items={menuItems} />
                </div>
              </div>

              <div
                className="mt-5 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4"
                aria-label={t('nodeDetails')}
              >
                <div className="bg-surface px-3 py-3">
                  <div className="meta-label">{t('progress')}</div>
                  <div className="mono-number mt-1.5 text-[1.02rem] font-medium">
                    {atomic ? (node.completed ? '100%' : '0%') : `${info.percent}%`}
                  </div>
                  <div className="mt-0.5 text-[0.6rem] text-faint">
                    {t('progressOf', { done: info.completed, total: info.total })}
                  </div>
                </div>
                <div className="bg-surface px-3 py-3">
                  <div className="meta-label">{t('totalTime')}</div>
                  <div className="mono-number mt-1.5 text-[1.02rem] font-medium">
                    {formatCompactDuration(time.total, lang)}
                  </div>
                  <div className="mt-0.5 text-[0.6rem] text-faint">{t('focus')}</div>
                </div>
                <div className="bg-surface px-3 py-3">
                  <div className="meta-label">{t('directTime')}</div>
                  <div className="mono-number mt-1.5 text-[1.02rem] font-medium">
                    {formatCompactDuration(time.direct, lang)}
                  </div>
                  <div className="mt-0.5 text-[0.6rem] text-faint">{t('descendantTime')}</div>
                </div>
                <div className="bg-surface px-3 py-3">
                  <div className="meta-label">{t('sessions')}</div>
                  <div className="mono-number mt-1.5 text-[1.02rem] font-medium">
                    {node.sessions.length}
                  </div>
                  <div className="mt-0.5 text-[0.6rem] text-faint">
                    {countLabel(node.sessions.length, lang, 'sessions')}
                  </div>
                </div>
              </div>

              <div className="mt-3" style={progressColorStyle(info.percent)}>
                <ProgressBar
                  percent={info.percent}
                  tone="completion"
                  label={t('progressOf', { done: info.completed, total: info.total })}
                />
              </div>
            </section>

            <section>
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-[0.74rem] font-semibold uppercase tracking-[0.12em]">
                    {t('children')}
                  </h2>
                  <span className="mono-number text-[0.62rem] text-faint">
                    {node.childIds.length}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn h-7 px-2.5 text-[0.66rem]"
                  onClick={() => onAddChild(node.id)}
                >
                  <PlusIcon size={13} />
                  {t('newChild')}
                </button>
              </div>
              <div className="panel overflow-hidden">
                <NodeList
                  ids={node.childIds}
                  parentId={node.id}
                  onEdit={onEdit}
                  onAddChild={onAddChild}
                  onMove={onMove}
                  onDelete={onDelete}
                  empty={
                    <div className="px-5 py-9 text-center">
                      <p className="text-[0.8rem] font-medium">{t('nodeEmptyTitle')}</p>
                      <p className="mx-auto mt-1.5 max-w-md text-[0.72rem] leading-relaxed text-muted">
                        {t('nodeEmptyBody')}
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary mt-4"
                        onClick={() => onAddChild(node.id)}
                      >
                        <PlusIcon size={14} />
                        {t('addFirstChild')}
                      </button>
                    </div>
                  }
                />
              </div>
            </section>

            <section>
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <h2 className="text-[0.74rem] font-semibold uppercase tracking-[0.12em]">
                  {t('notes')}
                </h2>
                <button
                  type="button"
                  className="btn h-7 px-2.5 text-[0.66rem]"
                  onClick={() => onEditNotes(node.id)}
                >
                  <PencilIcon size={13} />
                  {hasNotes ? t('editNotes') : t('addNotes')}
                </button>
              </div>
              <div className="panel px-5 py-4">
                {hasNotes ? (
                  <div
                    className="prose-leaf"
                    dangerouslySetInnerHTML={{ __html: safeNotes }}
                  />
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 py-1">
                    <p className="text-[0.75rem] text-muted">{t('noNotes')}</p>
                    <button
                      type="button"
                      className="btn h-7 px-2.5 text-[0.66rem]"
                      onClick={() => onEditNotes(node.id)}
                    >
                      <PlusIcon size={13} />
                      {t('addNotes')}
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-4" aria-label={t('nodeDetails')}>
            <TimerPanel nodeId={node.id} />

            <section className="panel p-4">
              <div className="flex items-center gap-2">
                <ClockIcon size={14} className="text-muted" />
                <h2 className="meta-label">{t('time')}</h2>
              </div>
              <dl className="mt-3 space-y-2.5 text-[0.72rem]">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted">{t('totalTime')}</dt>
                  <dd className="mono-number font-medium">{formatClock(time.total)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted">{t('directTime')}</dt>
                  <dd className="mono-number">{formatClock(time.direct)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted">{t('descendantTime')}</dt>
                  <dd className="mono-number">{formatClock(descendantTime)}</dd>
                </div>
                <div className="border-t border-line pt-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted">{t('sessions')}</dt>
                    <dd className="mono-number">{node.sessions.length}</dd>
                  </div>
                </div>
              </dl>
            </section>

            <section className="panel">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <div className="flex items-center gap-2">
                  <TimerIcon size={14} className="text-muted" />
                  <h2 className="meta-label">{t('recentSessions')}</h2>
                </div>
                <span className="mono-number text-[0.6rem] text-faint">
                  {node.sessions.length}
                </span>
              </div>
              {sessions.length === 0 ? (
                <p className="px-4 py-5 text-[0.7rem] leading-relaxed text-faint">
                  {t('noSessions')}
                </p>
              ) : (
                <div className="max-h-72 overflow-y-auto">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className="group flex items-start gap-2 border-b border-line px-4 py-2.5 last:border-b-0"
                    >
                      <span className="mt-0.5 text-muted">
                        {session.mode === 'countdown' ? (
                          <HourglassIcon size={13} />
                        ) : (
                          <TimerIcon size={13} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="mono-number text-[0.63rem] text-muted">
                          {formatDate(session.endedAt, lang)} · {formatTime(session.startedAt, lang)}
                          {' – '}
                          {formatTime(session.endedAt, lang)}
                        </div>
                        <div className="mt-0.5 text-[0.6rem] text-faint">
                          {session.mode === 'countdown' ? t('countdown') : t('stopwatch')}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="mono-number text-[0.65rem]">
                          {formatClock(session.durationMs)}
                        </span>
                        <button
                          type="button"
                          className="flex h-6 w-6 items-center justify-center text-faint opacity-0 transition-all hover:text-danger group-hover:opacity-100 focus:opacity-100"
                          onClick={() => deleteSession(node.id, session.id)}
                          aria-label={t('deleteSession')}
                          title={t('deleteSession')}
                        >
                          <TrashIcon size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}
