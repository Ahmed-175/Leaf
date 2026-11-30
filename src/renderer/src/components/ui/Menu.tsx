import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import type { JSX, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MoreIcon } from '../Icon'

export interface MenuItem {
  label: string
  icon?: ReactNode
  onSelect: () => void
  danger?: boolean
  disabled?: boolean
  separated?: boolean
}

interface MenuProps {
  label: string
  items: MenuItem[]
  trigger?: ReactNode
  triggerClassName?: string
  align?: 'start' | 'end'
}

interface Position {
  left?: number
  right?: number
  top?: number
  bottom?: number
}

export function Menu({
  label,
  items,
  trigger,
  triggerClassName = 'btn btn-ghost btn-icon',
  align = 'end'
}: MenuProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<Position>({})
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const updatePosition = useCallback(() => {
    const triggerElement = triggerRef.current
    if (!triggerElement) return
    const rect = triggerElement.getBoundingClientRect()
    const rtl = document.documentElement.dir === 'rtl'
    const horizontal: Position = {}
    if ((align === 'end' && !rtl) || (align === 'start' && rtl)) {
      horizontal.right = Math.max(8, window.innerWidth - rect.right)
    } else {
      horizontal.left = Math.max(8, rect.left)
    }
    const openUp = rect.bottom > window.innerHeight * 0.58
    setPosition(
      openUp
        ? { ...horizontal, bottom: Math.max(8, window.innerHeight - rect.top + 5) }
        : { ...horizontal, top: rect.bottom + 5 }
    )
  }, [align])

  useLayoutEffect(() => {
    if (open) updatePosition()
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent): void => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    const onScrollOrResize = (): void => setOpen(false)
    document.addEventListener('mousedown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onScrollOrResize)
    window.addEventListener('scroll', onScrollOrResize, true)
    const timer = window.setTimeout(() => {
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not([disabled])')?.focus()
    }, 10)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('mousedown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onScrollOrResize)
      window.removeEventListener('scroll', onScrollOrResize, true)
    }
  }, [open])

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const buttons = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])') ?? []
    )
    if (buttons.length === 0) return
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next =
      event.key === 'ArrowDown'
        ? buttons[(index + 1) % buttons.length]
        : buttons[(index - 1 + buttons.length) % buttons.length]
    next.focus()
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation()
          setOpen((value) => !value)
        }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {trigger ?? <MoreIcon size={16} />}
      </button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={label}
              style={position}
              className="fixed z-[70] w-52 border border-line bg-surface py-1 shadow-[0_16px_50px_rgba(0,0,0,0.18)] animate-fade-in"
              onKeyDown={onMenuKeyDown}
              onClick={(event) => event.stopPropagation()}
            >
              {items.map((item, index) => (
                <div key={`${item.label}-${index}`}>
                  {item.separated && index > 0 ? (
                    <div className="my-1 border-t border-line" role="separator" />
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-start text-[0.78rem] transition-colors hover:bg-raised disabled:opacity-35 ${
                      item.danger ? 'text-danger' : 'text-ink'
                    }`}
                    onClick={() => {
                      setOpen(false)
                      item.onSelect()
                    }}
                  >
                    <span className={`shrink-0 ${item.danger ? 'text-danger' : 'text-muted'}`}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                </div>
              ))}
            </div>,
            document.body
          )
        : null}
    </>
  )
}
