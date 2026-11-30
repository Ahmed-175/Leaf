import type { JSX } from 'react'
import { useApp } from '../store/AppContext'
import { AlertIcon, CheckCircleIcon, InfoIcon, XIcon } from './Icon'

export function Toasts(): JSX.Element {
  const { toasts, dismissToast, t } = useApp()

  return (
    <div
      className="pointer-events-none fixed bottom-4 end-4 z-[90] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.kind === 'error' ? 'alert' : 'status'}
          className="pointer-events-auto flex items-start gap-2.5 border border-line bg-surface px-3.5 py-3 shadow-[0_10px_40px_rgba(0,0,0,0.14)] animate-toast-in"
        >
          <span
            className={`mt-0.5 shrink-0 ${
              toast.kind === 'error'
                ? 'text-danger'
                : toast.kind === 'success'
                  ? 'text-ink'
                  : 'text-muted'
            }`}
          >
            {toast.kind === 'error' ? (
              <AlertIcon size={15} />
            ) : toast.kind === 'success' ? (
              <CheckCircleIcon size={15} />
            ) : (
              <InfoIcon size={15} />
            )}
          </span>
          <p className="min-w-0 flex-1 text-[0.76rem] leading-relaxed text-ink">{toast.message}</p>
          <button
            type="button"
            className="-me-1 -mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center text-faint transition-colors hover:text-ink"
            onClick={() => dismissToast(toast.id)}
            aria-label={t('dismiss')}
          >
            <XIcon size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}
