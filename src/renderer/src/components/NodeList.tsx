import { useState } from 'react'
import type { DragEvent, JSX, KeyboardEvent, ReactNode } from 'react'
import type { LeafNode } from '@shared/types'
import { useApp } from '../store/AppContext'
import { completionColor, progressColorStyle } from '../lib/data'
import { formatCompactDuration } from '../lib/format'
import { countLabel } from '../lib/i18n'
import {
  ArrowUpRightIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CircleIcon,
  FolderIcon,
  GripIcon,
  MoveIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon
} from './Icon'
import { Menu } from './ui/Menu'
import type { MenuItem } from './ui/Menu'
import { ProgressBar, ProgressRing } from './ui/Progress'

export interface NodeListActions {
  onEdit: (nodeId: string) => void
  onAddChild: (nodeId: string) => void
  onMove: (nodeId: string) => void
  onDelete: (nodeId: string) => void
}

interface NodeListProps extends NodeListActions {
  ids: string[]
  parentId: string | null
  empty?: ReactNode
}

interface DropTarget {
  id: string
  edge: 'before' | 'after'
}

export function NodeList({
  ids,
  parentId,
  empty,
  onEdit,
  onAddChild,
  onMove,
  onDelete
}: NodeListProps): JSX.Element {
  const {
    data,
    progress,
    timeTotals,
    lang,
    t,
    navigate,
    toggleComplete,
    moveNode
  } = useApp()
  const [dragId, setDragId] = useState<string | null>(null)
  const [drop, setDrop] = useState<DropTarget | null>(null)

  if (ids.length === 0) {
    return <>{empty ?? null}</>
  }

  const finishDrag = (): void => {
    setDragId(null)
    setDrop(null)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>, targetId: string): void => {
    event.preventDefault()
    event.stopPropagation()
    if (!dragId || !drop) {
      finishDrag()
      return
    }
    const targetIndex = ids.indexOf(targetId)
    if (targetIndex < 0) {
      finishDrag()
      return
    }
    let insertAt = targetIndex + (drop.edge === 'after' ? 1 : 0)
    const movingIndex = ids.indexOf(dragId)
    if (movingIndex >= 0 && movingIndex < insertAt) insertAt -= 1
    if (movingIndex !== insertAt) moveNode(dragId, parentId, insertAt)
    finishDrag()
  }

  const rowMenu = (node: LeafNode, index: number): MenuItem[] => {
    const items: MenuItem[] = [
      {
        label: t('open'),
        icon: <ArrowUpRightIcon size={14} />,
        onSelect: () => navigate(node.id)
      },
      {
        label: t('edit'),
        icon: <PencilIcon size={14} />,
        onSelect: () => onEdit(node.id)
      },
      {
        label: t('addChild'),
        icon: <PlusIcon size={14} />,
        onSelect: () => onAddChild(node.id)
      }
    ]
    if (node.childIds.length === 0) {
      items.push({
        label: node.completed ? t('markIncomplete') : t('markComplete'),
        icon: node.completed ? <CircleIcon size={14} /> : <CheckIcon size={14} />,
        onSelect: () => toggleComplete(node.id)
      })
    }
    items.push(
      {
        label: t('move'),
        icon: <MoveIcon size={14} />,
        onSelect: () => onMove(node.id)
      },
      {
        label: t('moveUp'),
        icon: <ChevronUpIcon size={14} />,
        disabled: index === 0,
        onSelect: () => moveNode(node.id, parentId, index - 1)
      },
      {
        label: t('moveDown'),
        icon: <ChevronDownIcon size={14} />,
        disabled: index === ids.length - 1,
        onSelect: () => moveNode(node.id, parentId, index + 1)
      },
      {
        label: t('delete'),
        icon: <TrashIcon size={14} />,
        danger: true,
        separated: true,
        onSelect: () => onDelete(node.id)
      }
    )
    return items
  }

  return (
    <div onDragLeave={() => setDrop(null)}>
      {ids.map((id, index) => {
        const node = data.nodes[id]
        if (!node) return null
        const info = progress[id] ?? { total: 0, completed: 0, percent: 0 }
        const time = timeTotals[id] ?? { direct: 0, total: 0 }
        const atomic = node.childIds.length === 0
        const active = data.activeTimer?.nodeId === node.id
        const dragging = dragId === node.id
        const edge = drop?.id === node.id ? drop.edge : null

        const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
          if (event.target !== event.currentTarget) return
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            navigate(node.id)
          }
        }

        return (
          <div
            key={node.id}
            role="link"
            tabIndex={0}
            draggable
            data-node-id={node.id}
            className={`group relative flex cursor-pointer items-start gap-3 border-b border-s-2 border-line px-2.5 py-3 text-start transition-colors last:border-b-0 hover:bg-raised/65 focus-visible:bg-raised/65 ${
              dragging ? 'opacity-35' : ''
            }`}
            style={{ borderInlineStartColor: completionColor(info.percent) }}
            onClick={() => navigate(node.id)}
            onKeyDown={onKeyDown}
            onDragStart={(event) => {
              setDragId(node.id)
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData('text/plain', node.id)
              setDrop(null)
            }}
            onDragEnd={finishDrag}
            onDragOver={(event) => {
              if (!dragId || dragId === node.id) return
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              const rect = event.currentTarget.getBoundingClientRect()
              const edge: 'before' | 'after' =
                event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
              if (drop?.id !== node.id || drop.edge !== edge) setDrop({ id: node.id, edge })
            }}
            onDrop={(event) => handleDrop(event, node.id)}
          >
            {edge ? (
              <div
                className={`absolute inset-x-1 z-10 h-px bg-ink ${
                  edge === 'before' ? 'top-0' : 'bottom-0'
                }`}
                aria-hidden="true"
              />
            ) : null}

            <span
              className="mt-0.5 hidden shrink-0 cursor-grab text-faint opacity-0 transition-opacity group-hover:opacity-100 sm:block"
              title={t('dragToReorder')}
              aria-hidden="true"
            >
              <GripIcon size={14} />
            </span>

            <div className="mt-0.5 shrink-0">
              {atomic ? (
                <button
                  type="button"
                  className="flex h-[19px] w-[19px] items-center justify-center border transition-colors"
                  style={{
                    borderColor: completionColor(info.percent),
                    color: completionColor(info.percent),
                    background: node.completed ? completionColor(info.percent) : 'transparent'
                  }}
                  onClick={(event) => {
                    event.stopPropagation()
                    toggleComplete(node.id)
                  }}
                  aria-label={node.completed ? t('markIncomplete') : t('markComplete')}
                  aria-pressed={node.completed}
                  title={node.completed ? t('markIncomplete') : t('markComplete')}
                >
                  {node.completed ? <CheckIcon size={12} className="text-paper" /> : null}
                </button>
              ) : (
                <ProgressRing
                  percent={info.percent}
                  size={19}
                  label={t('progressOf', {
                    done: info.completed,
                    total: info.total
                  })}
                  className="mt-px"
                  style={{ color: completionColor(info.percent) }}
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`truncate text-[0.84rem] font-medium tracking-[-0.01em] ${
                    atomic && node.completed ? 'text-muted line-through decoration-strong' : ''
                  }`}
                >
                  {node.title}
                </span>
                {active ? (
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full bg-ink ${
                      data.activeTimer?.running ? 'animate-soft-pulse' : 'opacity-40'
                    }`}
                    title={t('activeTimer')}
                  />
                ) : null}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[0.62rem] leading-relaxed text-muted">
                <span className="inline-flex items-center gap-1">
                  {atomic ? (
                    node.completed ? (
                      <CheckCircleIcon size={11} />
                    ) : (
                      <CircleIcon size={11} />
                    )
                  ) : (
                    <FolderIcon size={11} />
                  )}
                  {atomic
                    ? node.completed
                      ? t('completed')
                      : t('incomplete')
                    : t('progressOf', {
                        done: info.completed,
                        total: info.total
                      })}
                </span>
                <span aria-hidden="true" className="text-line">
                  /
                </span>
                <span>
                  {atomic ? t('atomicNode') : countLabel(node.childIds.length, lang, 'children')}
                </span>
                <span aria-hidden="true" className="text-line">
                  /
                </span>
                <span className="mono-number">{formatCompactDuration(time.total, lang)}</span>
              </div>
              {atomic ? null : (
                <div className="mt-2 max-w-[30rem]" style={progressColorStyle(info.percent)}>
                  <ProgressBar
                    percent={info.percent}
                    tone="completion"
                    label={t('progressOf', {
                      done: info.completed,
                      total: info.total
                    })}
                  />
                </div>
              )}
            </div>

            <div className="mt-0.5 flex shrink-0 items-center gap-0.5">
              {atomic ? null : (
                <span className="mono-number hidden px-1 text-[0.64rem] text-faint sm:inline">
                  {info.percent}%
                </span>
              )}
              <ChevronRightIcon size={14} className="flip-rtl hidden text-faint sm:block" />
              <Menu
                label={t('nodeActions')}
                items={rowMenu(node, index)}
                triggerClassName="btn btn-ghost btn-icon h-7 w-7 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
