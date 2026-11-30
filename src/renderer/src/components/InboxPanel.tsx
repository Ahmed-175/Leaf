import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, JSX } from 'react'
import type { LeafNode } from '@shared/types'
import { completionColor } from '../lib/data'
import { formatDate } from '../lib/format'
import { isNoteEmpty, noteSnippet } from '../lib/sanitize'
import { useApp } from '../store/AppContext'
import {
  CheckIcon,
  InboxIcon,
  MoveIcon,
  PlusIcon,
  TrashIcon
} from './Icon'
import { DeleteNodeDialog } from './DeleteNodeDialog'
import { InboxItemModal } from './InboxItemModal'
import { OrganizeInboxDialog } from './OrganizeInboxDialog'
import { Modal } from './ui/Modal'

interface InboxPanelProps {
  open: boolean
  onClose: () => void
}

export function InboxPanel({ open, onClose }: InboxPanelProps): JSX.Element {
  const { data, lang, t, addInboxItem, toggleComplete } = useApp()
  const [title, setTitle] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const [organizeId, setOrganizeId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const items = useMemo(() => {
    const nodes = data.inboxIds
      .map((id) => data.nodes[id])
      .filter((node): node is LeafNode => Boolean(node))
    return [...nodes].sort((a, b) => Number(a.completed) - Number(b.completed))
  }, [data])

  useEffect(() => {
    if (open) return
    setTitle('')
    setEditId(null)
    setOrganizeId(null)
    setDeleteId(null)
  }, [open])

  const handleAdd = (event: FormEvent): void => {
    event.preventDefault()
    const id = addInboxItem(title)
    if (!id) return
    setTitle('')
    inputRef.current?.focus()
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={t('inbox')}
        eyebrow={t('inboxEyebrow')}
        description={t('inboxHint')}
        closeLabel={t('close')}
        width="md"
        footer={
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {t('done')}
          </button>
        }
      >
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            ref={inputRef}
            data-testid="inbox-capture"
            data-autofocus
            className="field min-w-0 flex-1"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('inboxPlaceholder')}
            maxLength={500}
            autoComplete="off"
            aria-label={t('inboxPlaceholder')}
          />
          <button
            type="submit"
            className="btn btn-primary shrink-0"
            data-testid="inbox-add"
            disabled={title.trim().length === 0}
          >
            <PlusIcon size={14} />
            {t('add')}
          </button>
        </form>

        {items.length === 0 ? (
          <div className="mt-6 flex flex-col items-center border border-dashed border-strong bg-surface/55 px-6 py-10 text-center">
            <InboxIcon size={24} className="text-muted" />
            <p className="mt-4 text-[0.82rem] font-medium">{t('inboxEmptyTitle')}</p>
            <p className="mt-1.5 max-w-sm text-[0.72rem] leading-relaxed text-muted">
              {t('inboxEmptyBody')}
            </p>
          </div>
        ) : (
          <ul className="mt-4 max-h-[46vh] overflow-y-auto border border-line">
            {items.map((node) => {
              const color = completionColor(node.completed ? 100 : 0)
              const snippet = isNoteEmpty(node.description)
                ? ''
                : noteSnippet(node.description, 110)
              return (
                <li
                  key={node.id}
                  data-inbox-item={node.id}
                  className="group flex items-start gap-2.5 border-b border-line px-3 py-3 last:border-b-0"
                >
                  <button
                    type="button"
                    className="mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center border transition-colors"
                    style={{
                      borderColor: color,
                      color,
                      background: node.completed ? color : 'transparent'
                    }}
                    onClick={() => toggleComplete(node.id)}
                    aria-label={node.completed ? t('markIncomplete') : t('markComplete')}
                    aria-pressed={node.completed}
                    title={node.completed ? t('markIncomplete') : t('markComplete')}
                  >
                    {node.completed ? <CheckIcon size={12} className="text-paper" /> : null}
                  </button>

                  <button
                    type="button"
                    data-testid="inbox-item-title"
                    className="min-w-0 flex-1 text-start"
                    onClick={() => setEditId(node.id)}
                    title={t('edit')}
                  >
                    <span
                      className={`block truncate text-[0.82rem] font-medium tracking-[-0.01em] ${
                        node.completed ? 'text-muted line-through decoration-strong' : ''
                      }`}
                    >
                      {node.title}
                    </span>
                    {snippet ? (
                      <span className="mt-0.5 block truncate text-[0.66rem] text-muted">
                        {snippet}
                      </span>
                    ) : null}
                    <span className="mt-1 block text-[0.58rem] text-faint">
                      {t('capturedOn', { date: formatDate(node.createdAt, lang) })}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon h-7 w-7"
                      data-testid="inbox-organize"
                      onClick={() => setOrganizeId(node.id)}
                      aria-label={t('organize')}
                      title={t('organize')}
                    >
                      <MoveIcon size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon h-7 w-7 hover:text-danger"
                      onClick={() => setDeleteId(node.id)}
                      aria-label={t('delete')}
                      title={t('delete')}
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Modal>

      <InboxItemModal nodeId={editId} onClose={() => setEditId(null)} />
      <OrganizeInboxDialog nodeId={organizeId} onClose={() => setOrganizeId(null)} />
      <DeleteNodeDialog nodeId={deleteId} onClose={() => setDeleteId(null)} />
    </>
  )
}
