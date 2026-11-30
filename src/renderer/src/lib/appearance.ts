import { ARABIC_FONT_STACKS, ENGLISH_FONT_STACKS } from '@shared/fonts'
import type { Settings } from '@shared/types'

export function applyAppearance(settings: Settings): void {
  const root = document.documentElement
  root.classList.toggle('dark', settings.theme === 'dark')
  root.lang = settings.language
  root.dir = settings.language === 'ar' ? 'rtl' : 'ltr'
  root.style.setProperty('--font-en', ENGLISH_FONT_STACKS[settings.englishFont])
  root.style.setProperty('--font-ar', ARABIC_FONT_STACKS[settings.arabicFont])
  const size =
    settings.language === 'ar' ? settings.arabicFontSize : settings.englishFontSize
  root.style.fontSize = `${size}px`
}
