import type { JSX } from 'react'
import { useApp } from '../store/AppContext'
import { AlertIcon, XIcon } from './Icon'

export function Notices(): JSX.Element | null {
  const { warnings, dismissWarnings, saveError, retrySave, t } = useApp()

  if (warnings.length === 0 && !saveError) return null

  return (
    <div className="shrink-0 border-b border-line bg-raised/70">
      {warnings.length > 0 ? (
        <div className="flex items-start gap-3 px-4 py-3 sm:px-6" role="status">
          <AlertIcon size={16} className="mt-0.5 shrink-0 text-ink" />
          <div className="min-w-0 flex-1">
            <div className="meta-label">{t('warningTitle')}</div>
            <ul className="mt-1 space-y-1.5">
              {warnings.map((warning, index) => (
                <li key={`${warning.code}-${index}`} className="text-[0.74rem] leading-relaxed text-muted">
                  {warning.code === 'corrupt-data-preserved'
                    ? t('warningCorrupt')
                    : t('warningRecovered')}
                  {warning.detail ? (
                    <div className="mt-1 break-all font-mono text-[0.66rem] text-faint">
                      {t('warningFile', { path: warning.detail })}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon -me-1 -mt-1"
            onClick={dismissWarnings}
            aria-label={t('dismiss')}
            title={t('dismiss')}
          >
            <XIcon size={15} />
          </button>
        </div>
      ) : null}

      {saveError ? (
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line px-4 py-2.5 sm:px-6"
          role="alert"
        >
          <AlertIcon size={14} className="shrink-0 text-danger" />
          <span className="text-[0.72rem] font-medium text-danger">{t('saveFailed')}</span>
          <span className="min-w-0 flex-1 break-words text-[0.7rem] text-muted">{saveError}</span>
          <button type="button" className="btn h-7 px-2.5 text-[0.66rem]" onClick={retrySave}>
            {t('retry')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
