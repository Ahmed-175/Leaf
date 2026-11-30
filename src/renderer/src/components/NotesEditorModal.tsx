import { useEffect, useRef } from 'react'
import type { JSX, KeyboardEvent } from 'react'
import { sanitizeNote } from '../lib/sanitize'
import { useApp } from '../store/AppContext'
import { Modal } from './ui/Modal'

interface NotesEditorModalProps {
  nodeId: string | null
  onClose: () => void
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

export function NotesEditorModal({ nodeId, onClose }: NotesEditorModalProps): JSX.Element {
  const { data, t, updateNode } = useApp()
  const node = nodeId ? data.nodes[nodeId] : null
  const editorRef = useRef<HTMLDivElement>(null)
  const initialRef = useRef(node?.description ?? '')
  initialRef.current = node?.description ?? ''

  useEffect(() => {
    if (!nodeId) return
    const editor = editorRef.current
    if (!editor) return
    editor.innerHTML = sanitizeNote(initialRef.current)
  }, [nodeId])

  const focusEditor = (): void => {
    editorRef.current?.focus()
  }

  const command = (name: string, value?: string): void => {
    focusEditor()
    document.execCommand(name, false, value)
    focusEditor()
  }

  const inlineCode = (): void => {
    const editor = editorRef.current
    if (!editor) return
    editor.focus()
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      document.execCommand('insertHTML', false, '<code>code</code>')
      return
    }
    const range = selection.getRangeAt(0)
    const text = selection.toString()
    const code = document.createElement('code')
    code.textContent = text || 'code'
    try {
      range.deleteContents()
      range.insertNode(code)
      selection.removeAllRanges()
      const next = document.createRange()
      next.selectNodeContents(code)
      selection.addRange(next)
    } catch {
      document.execCommand('insertHTML', false, `<code>${escapeHtml(text)}</code>`)
    }
    focusEditor()
  }

  const save = (): void => {
    if (!node) return
    const html = sanitizeNote(editorRef.current?.innerHTML ?? '')
    if (html !== node.description) {
      updateNode(node.id, { description: html })
    }
    onClose()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      save()
    }
  }

  const tools: Array<{ label: string; text: string; run: () => void }> = [
    { label: t('bold'), text: 'B', run: () => command('bold') },
    { label: t('italic'), text: 'I', run: () => command('italic') },
    { label: t('heading'), text: 'H', run: () => command('formatBlock', '<h2>') },
    { label: t('bulletList'), text: '•', run: () => command('insertUnorderedList') },
    { label: t('numberedList'), text: '1.', run: () => command('insertOrderedList') },
    { label: t('inlineCode'), text: '</>', run: inlineCode },
    { label: t('quote'), text: '“', run: () => command('formatBlock', '<blockquote>') }
  ]

  return (
    <Modal
      open={Boolean(node)}
      onClose={onClose}
      title={t('editNotes')}
      description={node ? node.title : undefined}
      closeLabel={t('close')}
      width="lg"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="button" className="btn btn-primary" onClick={save}>
            {t('saveNotes')}
          </button>
        </>
      }
    >
      <div>
        <div className="flex flex-wrap items-center gap-0.5 border border-b-0 border-line bg-raised/60 p-1">
          {tools.map((tool) => (
            <button
              key={tool.label}
              type="button"
              className="flex h-8 min-w-8 items-center justify-center border border-transparent px-2 text-[0.72rem] font-medium text-muted transition-colors hover:border-line hover:bg-surface hover:text-ink"
              onMouseDown={(event) => event.preventDefault()}
              onClick={tool.run}
              aria-label={tool.label}
              title={tool.label}
            >
              {tool.text}
            </button>
          ))}
        </div>
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          data-autofocus
          data-placeholder={t('noteEditorPlaceholder')}
          onKeyDown={handleKeyDown}
          role="textbox"
          aria-multiline="true"
          aria-label={t('notes')}
          className="prose-leaf note-editor min-h-[280px] border border-line bg-surface px-4 py-3.5 focus:border-strong focus:outline-none"
        />
      </div>
    </Modal>
  )
}
