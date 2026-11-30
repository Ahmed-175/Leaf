import { useMemo, useState } from 'react'
import type { JSX } from 'react'
import type { LeafNode } from '@shared/types'
import { flattenTree } from '../lib/data'
import { countLabel } from '../lib/i18n'
import { useApp } from '../store/AppContext'
import { FolderIcon, NodeIcon, SearchIcon } from './Icon'
import { Modal } from './ui/Modal'

interface OrganizeInboxDialogProps {
  nodeId: string | null
  onClose: () => void
}

export function OrganizeInboxDialog({ nodeId, onClose }: OrganizeInboxDialogProps): JSX.Element {
  const { data, lang, t, organizeInboxItem, createNode, pushToast } = useApp()
  const item = nodeId ? data.nodes[nodeId] : null
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [newTitle, setNewTitle] = useState('')

  const flat = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    const entries = flattenTree(data)
    if (!normalized) return entries
    return entries.filter((entry) => {
      const node = data.nodes[entry.id]
      return Boolean(node && node.title.toLowerCase().includes(normalized))
    })
  }, [data, query])

  const finish = (destinationTitle: string | null): void => {
    if (!item) return
    if (!organizeInboxItem(item.id, selected)) {
      pushToast(t('invalidMove'), 'error')
      return
    }
    pushToast(
      destinationTitle
        ? t('organizedToast', { title: destinationTitle })
        : t('organizedTopLevel'),
      'success'
    )
    onClose()
  }

  const submit = (): void => {
    if (!item) return
    finish(selected ? data.nodes[selected]?.title ?? null : null)
  }

  const createAndMove = (): void => {
    const name = newTitle.trim()
    if (!item || !name) return
    const parentId = createNode(null, name)
    if (!parentId) {
      pushToast(t('genericError'), 'error')
      return
    }
    if (!organizeInboxItem(item.id, parentId)) {
      pushToast(t('invalidMove'), 'error')
      return
    }
    pushToast(t('organizedToast', { title: name }), 'success')
    onClose()
  }

  const destinationRow = (
    key: string,
    label: string,
    destinationId: string | null,
    node: LeafNode | null,
    depth = 0
  ): JSX.Element => {
    const active = selected === destinationId
    return (
      <button
        key={key}
        type="button"
        data-destination-id={destinationId ?? 'root'}
        className={`flex w-full items-center gap-2.5 border-b border-line px-3 py-2.5 text-start text-[0.78rem] transition-colors last:border-b-0 ${
          active ? 'bg-raised text-ink' : 'text-muted hover:bg-raised hover:text-ink'
        }`}
        style={{ paddingInlineStart: `${12 + depth * 18}px` }}
        onClick={() => setSelected(destinationId)}
        aria-pressed={active}
      >
        {node && node.childIds.length === 0 ? (
          <NodeIcon size={15} className="shrink-0" />
        ) : (
          <FolderIcon size={15} className="shrink-0" />
        )}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {node ? (
          <span className="shrink-0 text-[0.6rem] text-faint">
            {node.childIds.length > 0
              ? countLabel(node.childIds.length, lang, 'children')
              : t('atomicNode')}
          </span>
        ) : null}
        <span
          className={`h-2 w-2 shrink-0 rounded-full border ${
            active ? 'border-ink bg-ink' : 'border-strong'
          }`}
        />
      </button>
    )
  }

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={t('organizeItem')}
      eyebrow={t('organize')}
      description={item ? t('organizeBody', { title: item.title }) : undefined}
      closeLabel={t('close')}
      width="md"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="organize-confirm"
            onClick={submit}
          >
            {t('moveHere')}
          </button>
        </>
      }
    >
      <div>
        <label className="field-label" htmlFor="organize-search">
          {t('destination')}
        </label>
        <div className="relative">
          <span
            className="pointer-events-none absolute inset-y-0 start-2.5 flex items-center text-faint"
            aria-hidden="true"
          >
            <SearchIcon size={14} />
          </span>
          <input
            id="organize-search"
            data-testid="organize-search"
            data-autofocus
            className="field ps-8"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('destinationSearch')}
            autoComplete="off"
          />
        </div>

        <div className="mt-3 max-h-[320px] overflow-y-auto border border-line" data-testid="organize-list">
          {destinationRow('root', t('topLevel'), null, null)}
          {flat.map((entry) => {
            const node = data.nodes[entry.id]
            if (!node) return null
            return destinationRow(entry.id, node.title, entry.id, node, entry.depth)
          })}
          {flat.length === 0 ? (
            <p className="px-3 py-4 text-[0.72rem] text-faint">{t('noDestinations')}</p>
          ) : null}
        </div>

        <div className="mt-4 border border-line bg-raised/40 p-3">
          <div className="field-label">{t('createDestination')}</div>
          <div className="flex flex-wrap gap-2">
            <input
              className="field min-w-0 flex-1"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder={t('newDestinationPlaceholder')}
              maxLength={500}
              autoComplete="off"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  createAndMove()
                }
              }}
            />
            <button
              type="button"
              className="btn"
              disabled={newTitle.trim().length === 0}
              onClick={createAndMove}
            >
              {t('createAndMove')}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
