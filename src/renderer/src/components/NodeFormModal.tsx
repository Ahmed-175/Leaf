import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, JSX } from 'react'
import { fileToCoverImage } from '../lib/cover'
import { useApp } from '../store/AppContext'
import { ImageIcon, UploadIcon, XIcon } from './Icon'
import { Modal } from './ui/Modal'

export interface NodeFormPayload {
  title: string
  coverImage: string | null
}

interface NodeFormModalProps {
  open: boolean
  mode: 'create' | 'edit'
  parentTitle?: string
  initial?: { title: string; coverImage: string | null }
  onClose: () => void
  onSubmit: (payload: NodeFormPayload) => void
}

export function NodeFormModal({
  open,
  mode,
  parentTitle,
  initial,
  onClose,
  onSubmit
}: NodeFormModalProps): JSX.Element {
  const { t } = useApp()
  const [title, setTitle] = useState('')
  const [coverImage, setCoverImage] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const initialRef = useRef(initial)
  initialRef.current = initial
  const inputId = useId()
  const formId = useId()

  useEffect(() => {
    if (!open) return
    setTitle(initialRef.current?.title ?? '')
    setCoverImage(initialRef.current?.coverImage ?? null)
    setProcessing(false)
    setError(null)
  }, [open])

  const handleFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setProcessing(true)
    setError(null)
    try {
      const dataUrl = await fileToCoverImage(file)
      setCoverImage(dataUrl)
    } catch {
      setError(t('imageError'))
    } finally {
      setProcessing(false)
    }
  }

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault()
    if (processing) return
    onSubmit({ title: title.trim(), coverImage })
  }

  const titleText =
    mode === 'create'
      ? parentTitle
        ? t('newChildOf', { title: parentTitle })
        : t('createNode')
      : t('editNode')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={titleText}
      eyebrow={mode === 'create' ? t('newNode') : t('nodeDetails')}
      closeLabel={t('close')}
      width="md"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button
            type="submit"
            form={formId}
            className="btn btn-primary"
            disabled={processing}
          >
            {processing
              ? t('processing')
              : mode === 'create'
                ? t('create')
                : t('saveChanges')}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor={inputId} className="field-label">
            {t('title')}
          </label>
          <input
            id={inputId}
            data-testid="node-form-title"
            className="field"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('titlePlaceholder')}
            maxLength={500}
            autoComplete="off"
          />
        </div>

        <div>
          <div className="field-label">{t('coverImage')}</div>
          {coverImage ? (
            <div className="overflow-hidden border border-line">
              <div className="relative">
                <img
                  src={coverImage}
                  alt={t('coverImage')}
                  className="h-44 w-full object-cover"
                />
                <button
                  type="button"
                  className="absolute end-2 top-2 flex h-7 w-7 items-center justify-center border border-line bg-paper/90 text-ink backdrop-blur-sm transition-colors hover:bg-paper"
                  onClick={() => setCoverImage(null)}
                  aria-label={t('removeCover')}
                  title={t('removeCover')}
                >
                  <XIcon size={14} />
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line bg-raised/60 px-3 py-2">
                <span className="truncate text-[0.68rem] text-muted">{t('coverImage')}</span>
                <button
                  type="button"
                  className="btn h-7 px-2.5 text-[0.66rem]"
                  onClick={() => fileRef.current?.click()}
                  disabled={processing}
                >
                  <UploadIcon size={13} />
                  {t('changeCover')}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="flex w-full flex-col items-center justify-center gap-2 border border-dashed border-strong bg-raised/40 px-4 py-8 text-muted transition-colors hover:border-ink hover:text-ink"
              onClick={() => fileRef.current?.click()}
              disabled={processing}
            >
              {processing ? <ImageIcon size={22} className="opacity-50" /> : <UploadIcon size={20} />}
              <span className="text-[0.72rem] font-medium">
                {processing ? t('processing') : t('addCover')}
              </span>
              <span className="text-[0.62rem] text-faint">JPG · PNG · WebP</span>
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="sr-only"
            onChange={(event) => void handleFile(event)}
          />
        </div>

        {error ? (
          <p className="border-s-2 border-danger px-3 py-2 text-[0.74rem] leading-relaxed text-danger">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  )
}
