import type { ArabicFont, EnglishFont } from './types'

export const ENGLISH_FONT_STACKS: Record<EnglishFont, string> = {
  'jetbrains-mono': "'JetBrains Mono', ui-monospace, monospace",
  'cascadia-code': "'Cascadia Code', ui-monospace, monospace",
  'ibm-plex-sans': "'IBM Plex Sans', ui-sans-serif, sans-serif"
}

export const ARABIC_FONT_STACKS: Record<ArabicFont, string> = {
  'ibm-plex-sans-arabic': "'IBM Plex Sans Arabic', ui-sans-serif, sans-serif",
  tajawal: "'Tajawal', ui-sans-serif, sans-serif"
}

export const FONT_SIZE_MIN = 13
export const FONT_SIZE_MAX = 22
