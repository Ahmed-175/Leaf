import { useEffect, useId, useState } from 'react'
import type { FormEvent, JSX } from 'react'
import { formatDate } from '../lib/format'
import { sanitizeNote } from '../lib/sanitize'
import { useApp } from '../store/AppContext'
import { Modal } from './ui/Modal'

interface InboxItemModalProps {
  nodeId: string | null
  onClose: () => void
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/**
 * Keep inbox descriptions as plain text in the editor while storing the same
 * sanitized HTML shape that regular node notes use, so organizing an item into
 * the hierarchy preserves its content without a second format.
 */
function textToHtml(value: string): string {
  if (!value.trim()) return ''
  return value
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line) || '<br>'}</p>`)
    .join('')
}

function htmlToText(html: string): string {
  if (!html) return ''
  const parsed = new DOMParser().parseFromString(sanitizeNote(html), 'text/html')
  const blocks = Array.from(parsed.body.children)
  if (blocks.length === 0) return parsed.body.textContent ?? ''
  return blocks
    .map((block) => (block.tagName === 'BR' ? '' : block.textContent ?? ''))
    .join('\n')
}

export function InboxItemModal({ nodeId, onClose }: InboxItemModalProps): JSX.Element {
  const { data, lang, t, updateNode } = useApp()
  const node = nodeId ? data.nodes[nodeId] : null
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const titleId = useId()
  const descriptionId = useId()
  const formId = useId()

  useEffect(() => {
    if (!nodeId) return
    const current = data.nodes[nodeId]
    setTitle(current?.title ?? '')
    setDescription(htmlToText(current?.description ?? ''))
    // Only reinitialize when a different inbox item is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId])

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault()
    if (!node) return
    updateNode(node.id, { title, description: textToHtml(description) })
    onClose()
  }

  return (
    <Modal
      open={Boolean(node)}
      onClose={onClose}
      title={t('inboxItem')}
      eyebrow={t('edit')}
      description={node ? t('capturedOn', { date: formatDate(node.createdAt, lang) }) : undefined}
      closeLabel={t('close')}
      width="md"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" form={formId} className="btn btn-primary">
            {t('saveChanges')}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor={titleId} className="field-label">
            {t('title')}
          </label>
          <input
            id={titleId}
            data-testid="inbox-item-title-input"
            className="field"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('titlePlaceholder')}
            maxLength={500}
            autoComplete="off"
          />
        </div>

        <div>
          <label htmlFor={descriptionId} className="field-label">
            {t('addDescription')}
          </label>
          <textarea
            id={descriptionId}
            data-testid="inbox-item-description"
            className="field min-h-[150px] resize-y leading-relaxed"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t('descriptionPlaceholder')}
          />
        </div>
      </form>
    </Modal>
  )
}
