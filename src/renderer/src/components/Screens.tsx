import type { JSX } from 'react'
import { AlertIcon, LeafMark } from './Icon'
import { useApp } from '../store/AppContext'

export function LoadingScreen(): JSX.Element {
  const { t } = useApp()
  return (
    <div className="flex h-full items-center justify-center bg-paper px-6">
      <div className="flex w-full max-w-xs flex-col items-center text-center">
        <LeafMark size={28} className="text-ink" />
        <div className="mt-4 text-[0.92rem] font-semibold tracking-[-0.02em]">Leaf</div>
        <div className="mt-6 h-px w-36 overflow-hidden bg-line">
          <div className="h-full w-1/3 bg-ink animate-loading-bar" />
        </div>
        <div className="mt-3 text-[0.7rem] tracking-[0.04em] text-muted">{t('loadingWorkspace')}</div>
      </div>
    </div>
  )
}

export function LoadErrorScreen({
  message,
  onReload
}: {
  message: string
  onReload: () => void
}): JSX.Element {
  const { t } = useApp()
  return (
    <div className="flex h-full items-center justify-center bg-paper px-6">
      <div className="panel w-full max-w-lg p-6">
        <div className="flex items-start gap-3">
          <AlertIcon size={20} className="mt-0.5 shrink-0 text-danger" />
          <div className="min-w-0">
            <h1 className="text-[1rem] font-semibold tracking-[-0.015em]">{t('loadFailed')}</h1>
            <p className="mt-2 break-words text-[0.8rem] leading-relaxed text-muted">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <button type="button" className="btn btn-primary" onClick={onReload}>
            {t('reload')}
          </button>
        </div>
      </div>
    </div>
  )
}
