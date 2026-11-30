import type { JSX } from 'react'
import { subtreeIds } from '../lib/data'
import { countLabel } from '../lib/i18n'
import { useApp } from '../store/AppContext'
import { AlertIcon } from './Icon'
import { Modal } from './ui/Modal'

interface DeleteNodeDialogProps {
  nodeId: string | null
  onClose: () => void
}

export function DeleteNodeDialog({ nodeId, onClose }: DeleteNodeDialogProps): JSX.Element {
  const { data, lang, t, deleteNode, pushToast } = useApp()
  const node = nodeId ? data.nodes[nodeId] : null
  const descendants = node ? Math.max(0, subtreeIds(data, node.id).length - 1) : 0

  return (
    <Modal
      open={Boolean(node)}
      onClose={onClose}
      title={t('deleteNode')}
      closeLabel={t('close')}
      width="sm"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              if (!node) return
              deleteNode(node.id)
              pushToast(t('nodeDeleted'), 'success')
              onClose()
            }}
          >
            {t('deleteConfirm')}
          </button>
        </>
      }
    >
      {node ? (
        <div className="flex items-start gap-3">
          <AlertIcon size={18} className="mt-0.5 shrink-0 text-danger" />
          <div className="min-w-0">
            <p className="text-[0.88rem] font-medium leading-relaxed">
              {t('deleteQuestion')}
            </p>
            <p className="mt-2 break-words text-[0.78rem] leading-relaxed text-muted">
              {t('deleteBody', { title: node.title })}
            </p>
            {descendants > 0 ? (
              <p className="mt-1.5 text-[0.78rem] leading-relaxed text-muted">
                {t('deleteChildren', {
                  count: countLabel(descendants, lang, 'nodes')
                })}
              </p>
            ) : null}
            <p className="mt-4 text-[0.68rem] uppercase tracking-[0.1em] text-faint">
              {t('cannotUndo')}
            </p>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
