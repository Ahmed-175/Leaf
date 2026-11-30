import { useId } from 'react'
import type { JSX } from 'react'
import type { ArabicFont, EnglishFont } from '@shared/types'
import { ARABIC_FONTS, ENGLISH_FONTS } from '@shared/types'
import { ARABIC_FONT_STACKS, ENGLISH_FONT_STACKS, FONT_SIZE_MAX, FONT_SIZE_MIN } from '@shared/fonts'
import { useApp } from '../store/AppContext'
import {
  DownloadIcon,
  LeafMark,
  MoonIcon,
  SunIcon,
  UploadIcon
} from './Icon'
import { Modal } from './ui/Modal'

const ENGLISH_LABELS: Record<EnglishFont, string> = {
  'jetbrains-mono': 'JetBrains Mono',
  'cascadia-code': 'Cascadia Code',
  'ibm-plex-sans': 'IBM Plex Sans'
}

const ARABIC_LABELS: Record<ArabicFont, string> = {
  'ibm-plex-sans-arabic': 'IBM Plex Sans Arabic',
  tajawal: 'Tajawal'
}

const APP_VERSION = '1.0.0'

function Section({
  title,
  children,
  aside
}: {
  title: string
  children: JSX.Element | JSX.Element[]
  aside?: JSX.Element
}): JSX.Element {
  return (
    <section className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-muted">
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function SettingsModal({
  open,
  onClose
}: {
  open: boolean
  onClose: () => void
}): JSX.Element {
  const { data, lang, t, updateSettings, exportBackup, startImport, dataPath } = useApp()
  const settings = data.settings
  const countdownId = useId()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('settingsTitle')}
      eyebrow="Leaf"
      closeLabel={t('close')}
      width="lg"
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          {t('done')}
        </button>
      }
    >
      <div className="space-y-6">
        <Section title={t('appearance')}>
          <div className="space-y-4">
            <div>
              <div className="field-label">{t('theme')}</div>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('theme')}>
                {(['light', 'dark'] as const).map((theme) => {
                  const active = settings.theme === theme
                  return (
                    <button
                      key={theme}
                      type="button"
                      className={`flex items-center gap-3 border px-3 py-2.5 text-start transition-colors ${
                        active
                          ? 'border-ink bg-raised text-ink'
                          : 'border-line text-muted hover:border-strong hover:text-ink'
                      }`}
                      onClick={() => updateSettings({ theme })}
                      aria-pressed={active}
                    >
                      {theme === 'light' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
                      <span className="text-[0.76rem] font-medium">
                        {theme === 'light' ? t('light') : t('dark')}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <div className="field-label">{t('language')}</div>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('language')}>
                {(['en', 'ar'] as const).map((language) => {
                  const active = settings.language === language
                  return (
                    <button
                      key={language}
                      type="button"
                      className={`flex items-center justify-between border px-3 py-2.5 text-start transition-colors ${
                        active
                          ? 'border-ink bg-raised text-ink'
                          : 'border-line text-muted hover:border-strong hover:text-ink'
                      }`}
                      onClick={() => updateSettings({ language })}
                      aria-pressed={active}
                    >
                      <span className="text-[0.76rem] font-medium">
                        {language === 'en' ? t('english') : t('arabic')}
                      </span>
                      <span className="text-[0.58rem] uppercase tracking-[0.1em] text-faint">
                        {language === 'en' ? 'LTR' : 'RTL'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </Section>

        <Section title={t('typography')} aside={<span className="text-[0.6rem] text-faint">{t('typographyHint')}</span>}>
          <div className="space-y-5">
            <div>
              <div className="field-label">{t('englishFont')}</div>
              <div className="space-y-1.5" role="group" aria-label={t('englishFont')}>
                {ENGLISH_FONTS.map((font) => {
                  const active = settings.englishFont === font
                  return (
                    <button
                      key={font}
                      type="button"
                      className={`flex w-full items-center justify-between gap-4 border px-3 py-2 text-start transition-colors ${
                        active
                          ? 'border-ink bg-raised'
                          : 'border-line text-muted hover:border-strong'
                      }`}
                      onClick={() => updateSettings({ englishFont: font })}
                      aria-pressed={active}
                    >
                      <span className="text-[0.76rem] text-ink" style={{ fontFamily: ENGLISH_FONT_STACKS[font] }}>
                        {ENGLISH_LABELS[font]}
                      </span>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full border ${
                          active ? 'border-ink bg-ink' : 'border-strong'
                        }`}
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <div className="field-label">{t('arabicFont')}</div>
              <div className="space-y-1.5" role="group" aria-label={t('arabicFont')}>
                {ARABIC_FONTS.map((font) => {
                  const active = settings.arabicFont === font
                  return (
                    <button
                      key={font}
                      type="button"
                      className={`flex w-full items-center justify-between gap-4 border px-3 py-2 text-start transition-colors ${
                        active
                          ? 'border-ink bg-raised'
                          : 'border-line text-muted hover:border-strong'
                      }`}
                      onClick={() => updateSettings({ arabicFont: font })}
                      aria-pressed={active}
                    >
                      <span className="text-[0.8rem] text-ink" style={{ fontFamily: ARABIC_FONT_STACKS[font] }}>
                        {ARABIC_LABELS[font]}
                      </span>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full border ${
                          active ? 'border-ink bg-ink' : 'border-strong'
                        }`}
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="field-label mb-0">{t('englishFont')}</span>
                  <span className="mono-number text-[0.62rem] text-faint">
                    {settings.englishFontSize}px
                  </span>
                </div>
                <input
                  type="range"
                  className="range"
                  min={FONT_SIZE_MIN}
                  max={FONT_SIZE_MAX}
                  step={1}
                  value={settings.englishFontSize}
                  onChange={(event) =>
                    updateSettings({ englishFontSize: Number(event.target.value) })
                  }
                  aria-label={`${t('englishFont')} ${t('fontSize')}`}
                />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="field-label mb-0">{t('arabicFont')}</span>
                  <span className="mono-number text-[0.62rem] text-faint">
                    {settings.arabicFontSize}px
                  </span>
                </div>
                <input
                  type="range"
                  className="range"
                  min={FONT_SIZE_MIN}
                  max={FONT_SIZE_MAX}
                  step={1}
                  value={settings.arabicFontSize}
                  onChange={(event) =>
                    updateSettings({ arabicFontSize: Number(event.target.value) })
                  }
                  aria-label={`${t('arabicFont')} ${t('fontSize')}`}
                />
              </div>
            </div>

            <div className="border border-line bg-raised/45 px-4 py-3.5">
              <div className="meta-label mb-2">{t('preview')}</div>
              <div
                className="text-ink"
                dir="ltr"
                style={{
                  fontFamily: ENGLISH_FONT_STACKS[settings.englishFont],
                  fontSize: `${settings.englishFontSize}px`
                }}
              >
                The quick brown fox jumps over the lazy dog.
              </div>
              <div
                className="mt-2 text-ink"
                dir="rtl"
                style={{
                  fontFamily: ARABIC_FONT_STACKS[settings.arabicFont],
                  fontSize: `${settings.arabicFontSize}px`
                }}
              >
                مساحة هادئة لكل شيء.
              </div>
            </div>
          </div>
        </Section>

        <Section title={t('focus')}>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor={countdownId} className="field-label">
                {t('focusLength')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={countdownId}
                  type="number"
                  className="field mono-number w-24"
                  min={1}
                  max={720}
                  value={settings.countdownMinutes}
                  onChange={(event) =>
                    updateSettings({
                      countdownMinutes: Number.parseInt(event.target.value, 10) || 1
                    })
                  }
                />
                <span className="text-[0.7rem] text-muted">{t('minutes')}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pb-0.5">
              {[15, 25, 45, 60].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`btn h-8 px-2.5 text-[0.66rem] ${
                    settings.countdownMinutes === preset ? 'border-ink bg-raised' : ''
                  }`}
                  onClick={() => updateSettings({ countdownMinutes: preset })}
                >
                  {preset} {t('minutesShort')}
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section title={t('data')}>
          <div className="space-y-4">
            <p className="text-[0.72rem] leading-relaxed text-muted">{t('dataSafety')}</p>
            <div>
              <div className="field-label">{t('storageLocation')}</div>
              <div className="max-h-20 select-all overflow-auto break-all border border-line bg-raised/50 px-3 py-2 font-mono text-[0.62rem] leading-relaxed text-muted">
                {dataPath || '—'}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                className="btn justify-start"
                onClick={() => void exportBackup()}
              >
                <DownloadIcon size={14} />
                <span className="text-start">
                  <span className="block font-medium">{t('exportBackup')}</span>
                  <span className="mt-0.5 block text-[0.6rem] font-normal text-faint">
                    {t('exportHint')}
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="btn justify-start"
                onClick={() => void startImport()}
              >
                <UploadIcon size={14} />
                <span className="text-start">
                  <span className="block font-medium">{t('importBackup')}</span>
                  <span className="mt-0.5 block text-[0.6rem] font-normal text-faint">
                    {t('importHint')}
                  </span>
                </span>
              </button>
            </div>
          </div>
        </Section>

        <Section title={t('about')}>
          <div className="flex items-start gap-3">
            <LeafMark size={24} className="mt-0.5 shrink-0 text-ink" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-[0.86rem] font-semibold tracking-[-0.02em]">Leaf</span>
                <span className="mono-number text-[0.62rem] text-faint">
                  {t('version')} {APP_VERSION}
                </span>
              </div>
              <p className="mt-1.5 max-w-lg text-[0.72rem] leading-relaxed text-muted">
                {t('aboutText')}
              </p>
              <p className="mt-2 text-[0.6rem] uppercase tracking-[0.12em] text-faint">
                {lang === 'ar' ? 'محلي بالكامل' : 'Fully local'}
              </p>
            </div>
          </div>
        </Section>
      </div>
    </Modal>
  )
}
