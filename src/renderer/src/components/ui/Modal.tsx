import { useEffect, useId, useRef } from 'react'
import type { JSX, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { XIcon } from '../Icon'

const modalStack: symbol[] = []

const widths: Record<string, string> = {
  sm: 'max-w-[440px]',
  md: 'max-w-[580px]',
  lg: 'max-w-[720px]',
  xl: 'max-w-[860px]'
}

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  eyebrow?: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  width?: keyof typeof widths
  closeLabel: string
  zIndex?: number
  dismissible?: boolean
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  description,
  children,
  footer,
  width = 'md',
  closeLabel,
  zIndex = 50,
  dismissible = true
}: ModalProps): JSX.Element | null {
  const panelRef = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const stackId = useRef(Symbol('modal'))
  const onCloseRef = useRef(onClose)
  const titleId = useId()
  const descriptionId = useId()
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    previousFocus.current = document.activeElement as HTMLElement | null
    modalStack.push(stackId.current)
    const id = stackId.current
    const timer = window.setTimeout(() => {
      const panel = panelRef.current
      if (!panel) return
      const target = panel.querySelector<HTMLElement>(
        '[data-autofocus], input, textarea, select, button'
      )
      ;(target ?? panel).focus()
    }, 20)

    const onKeyDown = (event: KeyboardEvent): void => {
      if (modalStack[modalStack.length - 1] !== id) return
      if (event.key === 'Escape' && dismissible) {
        event.preventDefault()
        onCloseRef.current()
      }
      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null)
      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
      const index = modalStack.lastIndexOf(id)
      if (index >= 0) modalStack.splice(index, 1)
      previousFocus.current?.focus()
    }
  }, [open, dismissible])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 flex items-start justify-center overflow-y-auto bg-black/35 p-4 pt-[8vh] backdrop-blur-[1px] animate-fade-in sm:p-6 sm:pt-[10vh]"
      style={{ zIndex }}
      onMouseDown={(event) => {
        if (dismissible && event.target === event.currentTarget) onClose()
      }}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`panel flex max-h-[84vh] w-full flex-col rounded-sm shadow-[0_24px_90px_rgba(0,0,0,0.22)] animate-panel-in ${widths[width]}`}
      >
        {title ? (
          <div className="flex items-start justify-between gap-6 border-b border-line px-5 py-4 sm:px-6">
            <div className="min-w-0">
              {eyebrow ? <div className="meta-label mb-1.5">{eyebrow}</div> : null}
              <h2 id={titleId} className="text-[1.02rem] font-semibold tracking-[-0.015em]">
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} className="mt-1.5 max-w-prose text-[0.8rem] leading-relaxed text-muted">
                  {description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-icon -me-1 -mt-1"
              onClick={onClose}
              aria-label={closeLabel}
            >
              <XIcon size={16} />
            </button>
          </div>
        ) : null}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-raised/60 px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  )
}
