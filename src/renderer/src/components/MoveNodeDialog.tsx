import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import { flattenTree, parentMap, subtreeIds } from '../lib/data'
import { countLabel } from '../lib/i18n'
import { useApp } from '../store/AppContext'
import { FolderIcon, NodeIcon } from './Icon'
import { Modal } from './ui/Modal'

interface MoveNodeDialogProps {
  nodeId: string | null
  onClose: () => void
}

export function MoveNodeDialog({ nodeId, onClose }: MoveNodeDialogProps): JSX.Element {
  const { data, lang, t, moveNode, pushToast } = useApp()
  const node = nodeId ? data.nodes[nodeId] : null
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    if (!nodeId) return
    setSelected(parentMap(data)[nodeId] ?? null)
    // The dialog is read-only while open, so the destination list only needs
    // to initialize when a different node is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId])

  const blocked = node ? new Set(subtreeIds(data, node.id)) : new Set<string>()
  const flat = flattenTree(data)

  const submit = (): void => {
    if (!node) return
    if (!moveNode(node.id, selected)) {
      pushToast(t('invalidMove'), 'error')
      return
    }
    onClose()
  }

  return (
    <Modal
      open={Boolean(node)}
      onClose={onClose}
      title={t('moveNode')}
      description={node ? t('moveBody', { title: node.title }) : undefined}
      eyebrow={t('destination')}
      closeLabel={t('close')}
      width="md"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="button" className="btn btn-primary" onClick={submit}>
            {t('moveHere')}
          </button>
        </>
      }
    >
      <div className="max-h-[380px] overflow-y-auto border border-line">
        <button
          type="button"
          className={`flex w-full items-center gap-2.5 border-b border-line px-3 py-2.5 text-start text-[0.78rem] transition-colors hover:bg-raised ${
            selected === null ? 'bg-raised text-ink' : 'text-muted'
          }`}
          onClick={() => setSelected(null)}
          aria-pressed={selected === null}
        >
          <FolderIcon size={15} className="shrink-0" />
          <span className="font-medium">{t('topLevel')}</span>
          <span
            className={`ms-auto h-2 w-2 rounded-full border ${
              selected === null ? 'border-ink bg-ink' : 'border-strong'
            }`}
          />
        </button>

        {flat.map((entry) => {
          const item = data.nodes[entry.id]
          if (!item) return null
          const disabled = blocked.has(entry.id)
          const active = selected === entry.id
          return (
            <button
              key={entry.id}
              type="button"
              disabled={disabled}
              className={`flex w-full items-center gap-2.5 border-b border-line px-3 py-2.5 text-start text-[0.78rem] transition-colors last:border-b-0 ${
                disabled
                  ? 'cursor-not-allowed text-faint opacity-45'
                  : active
                    ? 'bg-raised text-ink'
                    : 'text-muted hover:bg-raised hover:text-ink'
              }`}
              style={{ paddingInlineStart: `${12 + entry.depth * 18}px` }}
              onClick={() => setSelected(entry.id)}
              aria-pressed={active}
            >
              {item.childIds.length > 0 ? (
                <FolderIcon size={15} className="shrink-0" />
              ) : (
                <NodeIcon size={15} className="shrink-0" />
              )}
              <span className="min-w-0 flex-1 truncate">{item.title}</span>
              <span className="shrink-0 text-[0.6rem] text-faint">
                {item.childIds.length > 0
                  ? countLabel(item.childIds.length, lang, 'children')
                  : t('atomicNode')}
              </span>
              <span
                className={`h-2 w-2 shrink-0 rounded-full border ${
                  active ? 'border-ink bg-ink' : 'border-strong'
                }`}
              />
            </button>
          )
        })}
      </div>
    </Modal>
  )
}
