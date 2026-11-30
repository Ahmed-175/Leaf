import { useState } from 'react'
import type { JSX } from 'react'
import { useApp } from '../store/AppContext'
import { countLabel } from '../lib/i18n'
import { UploadIcon } from './Icon'
import { Modal } from './ui/Modal'

export function ImportDialog(): JSX.Element | null {
  const { importPending, confirmImport, cancelImport, lang, t } = useApp()
  const [busy, setBusy] = useState(false)

  if (!importPending) return null

  const handleConfirm = async (): Promise<void> => {
    setBusy(true)
    try {
      await confirmImport()
    } finally {
      setBusy(false)
    }
  }

  const handleClose = (): void => {
    if (busy) return
    cancelImport()
  }

  return (
    <Modal
      open
      onClose={handleClose}
      title={t('importTitle')}
      eyebrow={t('data')}
      description={t('importBody', { file: importPending.fileName })}
      closeLabel={t('close')}
      zIndex={60}
      dismissible={!busy}
      footer={
        <>
          <button
            type="button"
            className="btn"
            onClick={handleClose}
            disabled={busy}
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => void handleConfirm()}
            disabled={busy}
            data-autofocus
          >
            <UploadIcon size={14} />
            {busy ? t('processing') : t('importConfirm')}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="border border-line bg-raised/55 px-4 py-3.5">
          <div className="meta-label">{t('importBackup')}</div>
          <p className="mt-2 break-all font-mono text-[0.72rem] leading-relaxed text-ink">
            {importPending.fileName}
          </p>
        </div>

        <div>
          <div className="field-label">{t('overview')}</div>
          <ul className="divide-y divide-line border border-line">
            <li className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-[0.74rem] text-muted">{t('importNodes')}</span>
              <span className="mono-number text-[0.74rem] text-ink">
                {countLabel(importPending.nodeCount, lang, 'nodes')}
              </span>
            </li>
            <li className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-[0.74rem] text-muted">{t('importAtomic')}</span>
              <span className="mono-number text-[0.74rem] text-ink">
                {countLabel(importPending.atomicCount, lang, 'tasks')}
              </span>
            </li>
            <li className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-[0.74rem] text-muted">{t('sessions')}</span>
              <span className="mono-number text-[0.74rem] text-ink">
                {countLabel(importPending.sessionCount, lang, 'sessions')}
              </span>
            </li>
          </ul>
        </div>

        <p className="text-[0.7rem] leading-relaxed text-faint">{t('dataSafety')}</p>
      </div>
    </Modal>
  )
}
