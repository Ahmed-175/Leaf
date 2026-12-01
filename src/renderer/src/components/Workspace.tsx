import { useMemo, useState } from 'react'
import type { JSX } from 'react'
import { useApp } from '../store/AppContext'
import { computeStats } from '../lib/stats'
import type { Stats } from '../lib/stats'
import type { Translator } from '../lib/i18n'
import { countLabel } from '../lib/i18n'
import { formatCompactDuration, formatDateLong } from '../lib/format'
import type { Language } from '@shared/types'
import { CalendarIcon, LeafMark, PlusIcon } from './Icon'
import { ActivityHeatmap } from './ActivityHeatmap'
import { DeleteNodeDialog } from './DeleteNodeDialog'
import { FocusedNode } from './FocusedNode'
import { MoveNodeDialog } from './MoveNodeDialog'
import { NodeFormModal } from './NodeFormModal'
import type { NodeFormPayload } from './NodeFormModal'
import { NodeList } from './NodeList'
import { NotesEditorModal } from './NotesEditorModal'
import { StatsPanel } from './StatsPanel'
import { useNow } from '../lib/useNow'

function motivationText(stats: Stats, t: Translator, lang: Language): string {
  const { key, count, ms } = stats.motivation
  switch (key) {
    case 'motivationFocus':
      return t(key, { time: formatCompactDuration(ms ?? 0, lang) })
    case 'motivationCompleted':
      return t(key, { count: count ?? 0 })
    case 'motivationBoth':
      return t(key, {
        count: count ?? 0,
        time: formatCompactDuration(ms ?? 0, lang)
      })
    default:
      return t(key)
  }
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }): JSX.Element {
  return (
    <div className="panel px-4 py-3.5">
      <div className="meta-label">{label}</div>
      <div className="mono-number mt-2 text-[1.24rem] font-medium tracking-[-0.025em]">{value}</div>
      <div className="mt-1 text-[0.6rem] text-faint">{sub}</div>
    </div>
  )
}

export function Workspace(): JSX.Element {
  const {
    data,
    lang,
    t,
    currentNodeId,
    navigate,
    createNode,
    updateNode
  } = useApp()
  const [createState, setCreateState] = useState<{ parentId: string | null } | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [moveId, setMoveId] = useState<string | null>(null)
  const [notesId, setNotesId] = useState<string | null>(null)

  const now = useNow(data.activeTimer ? 1000 : 30_000)
  const stats = useMemo(() => computeStats(data, now), [data, now])
  const current = currentNodeId ? data.nodes[currentNodeId] : null
  const editingNode = editId ? data.nodes[editId] : null

  const createParentTitle = createState?.parentId
    ? data.nodes[createState.parentId]?.title
    : undefined

  const handleCreate = (payload: NodeFormPayload): void => {
    if (!createState) return
    const id = createNode(createState.parentId, payload.title)
    if (!id) return
    if (payload.coverImage) updateNode(id, { coverImage: payload.coverImage })
    setCreateState(null)
    navigate(id)
  }

  const handleEdit = (payload: NodeFormPayload): void => {
    if (!editId) return
    updateNode(editId, payload)
    setEditId(null)
  }

  if (current) {
    return (
      <>
        <FocusedNode
          nodeId={current.id}
          onEdit={setEditId}
          onAddChild={(parentId) => setCreateState({ parentId })}
          onMove={setMoveId}
          onDelete={setDeleteId}
          onEditNotes={setNotesId}
        />
        <NodeFormModal
          open={createState !== null}
          mode="create"
          parentTitle={createParentTitle}
          onClose={() => setCreateState(null)}
          onSubmit={handleCreate}
        />
        <NodeFormModal
          open={editId !== null}
          mode="edit"
          initial={
            editingNode
              ? { title: editingNode.title, coverImage: editingNode.coverImage }
              : undefined
          }
          onClose={() => setEditId(null)}
          onSubmit={handleEdit}
        />
        <DeleteNodeDialog nodeId={deleteId} onClose={() => setDeleteId(null)} />
        <MoveNodeDialog nodeId={moveId} onClose={() => setMoveId(null)} />
        <NotesEditorModal nodeId={notesId} onClose={() => setNotesId(null)} />
      </>
    )
  }

  return (
    <>
      <div className="h-full overflow-y-auto">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-7 sm:px-6 lg:px-8">
          <header className="flex flex-wrap items-start justify-between gap-5 border-b border-line pb-6">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[0.62rem] font-medium uppercase tracking-[0.13em] text-muted">
                <CalendarIcon size={13} />
                <span>{formatDateLong(new Date(now), lang)}</span>
              </div>
              <h1 className="mt-2.5 text-[clamp(1.8rem,4vw,2.55rem)] font-semibold leading-[1.05] tracking-[-0.045em]">
                {t('workspace')}
              </h1>
              <p className="mt-2.5 max-w-xl text-[0.8rem] leading-relaxed text-muted">
                {motivationText(stats, t, lang)}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="new-node"
              onClick={() => setCreateState({ parentId: null })}
            >
              <PlusIcon size={15} />
              {t('newNode')}
            </button>
          </header>

          {data.rootIds.length === 0 ? (
            <div className="mt-6 flex min-h-[380px] flex-col items-center justify-center border border-dashed border-strong bg-surface/55 px-6 py-14 text-center">
              <LeafMark size={30} className="text-muted" />
              <h2 className="mt-5 text-[1.15rem] font-semibold tracking-[-0.02em]">
                {t('workspaceEmptyTitle')}
              </h2>
              <p className="mt-2 max-w-md text-[0.78rem] leading-relaxed text-muted">
                {t('workspaceEmptyBody')}
              </p>
              <button
                type="button"
                className="btn btn-primary mt-6"
                onClick={() => setCreateState({ parentId: null })}
              >
                <PlusIcon size={15} />
                {t('createFirstNode')}
              </button>
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
                <Metric
                  label={t('focusToday')}
                  value={formatCompactDuration(stats.todayMs, lang)}
                  sub={t('today')}
                />
                <Metric
                  label={t('completedToday')}
                  value={String(stats.completedToday)}
                  sub={t('completedTasksShort', { count: stats.completedToday })}
                />
                <Metric
                  label={t('last7Days')}
                  value={formatCompactDuration(stats.weekMs, lang)}
                  sub={t('focus')}
                />
                <Metric
                  label={t('overallProgress')}
                  value={`${stats.overall.percent}%`}
                  sub={t('progressOf', {
                    done: stats.overall.completed,
                    total: stats.overall.total
                  })}
                />
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px] xl:gap-8">
                <section className="min-w-0">
                  <div className="mb-2.5 flex items-baseline justify-between gap-3">
                    <h2 className="text-[0.74rem] font-semibold uppercase tracking-[0.12em]">
                      {t('topLevel')}
                    </h2>
                    <span className="text-[0.62rem] text-faint">
                      {countLabel(data.rootIds.length, lang, 'nodes')}
                    </span>
                  </div>
                  <div className="panel overflow-hidden">
                    <NodeList
                      ids={data.rootIds}
                      parentId={null}
                      onEdit={setEditId}
                      onAddChild={(parentId) => setCreateState({ parentId })}
                      onMove={setMoveId}
                      onDelete={setDeleteId}
                    />
                  </div>
                  <p className="mt-2 text-[0.6rem] text-faint">{t('dragToReorder')}</p>
                </section>

                <aside aria-label={t('overview')}>
                  <StatsPanel stats={stats} />
                </aside>
              </div>

              <div className="mt-6">
                <ActivityHeatmap data={data} />
              </div>
            </>
          )}
        </div>
      </div>

      <NodeFormModal
        open={createState !== null}
        mode="create"
        parentTitle={createParentTitle}
        onClose={() => setCreateState(null)}
        onSubmit={handleCreate}
      />
      <NodeFormModal
        open={editId !== null}
        mode="edit"
        initial={
          editingNode
            ? { title: editingNode.title, coverImage: editingNode.coverImage }
            : undefined
        }
        onClose={() => setEditId(null)}
        onSubmit={handleEdit}
      />
      <DeleteNodeDialog nodeId={deleteId} onClose={() => setDeleteId(null)} />
      <MoveNodeDialog nodeId={moveId} onClose={() => setMoveId(null)} />
      <NotesEditorModal nodeId={notesId} onClose={() => setNotesId(null)} />
    </>
  )
}
