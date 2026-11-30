import type { Language } from '@shared/types'

export function localeFor(language: Language): string {
  return language === 'ar' ? 'ar-u-nu-latn' : 'en-GB'
}

export function formatClock(milliseconds: number, round: 'floor' | 'ceil' = 'floor'): string {
  const safe = Math.max(0, milliseconds)
  const seconds = round === 'ceil' ? Math.ceil(safe / 1000) : Math.floor(safe / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remaining = seconds % 60
  return [hours, minutes, remaining].map((value) => String(value).padStart(2, '0')).join(':')
}

export function formatCompactDuration(milliseconds: number, language: Language): string {
  const safe = Math.max(0, milliseconds)
  const totalSeconds = Math.floor(safe / 1000)
  if (totalSeconds < 60) return `${totalSeconds}${language === 'ar' ? 'ث' : 's'}`
  const totalMinutes = Math.floor(totalSeconds / 60)
  if (totalMinutes < 60) return `${totalMinutes}${language === 'ar' ? 'د' : 'm'}`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${hours}${language === 'ar' ? 'س' : 'h'} ${String(minutes).padStart(2, '0')}${
    language === 'ar' ? 'د' : 'm'
  }`
}

export function formatMinutes(minutes: number, language: Language): string {
  return formatCompactDuration(minutes * 60_000, language)
}

export function formatDate(
  value: string | number | Date,
  language: Language,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
): string {
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  return new Intl.DateTimeFormat(localeFor(language), options).format(date)
}

export function formatTime(
  value: string | number | Date,
  language: Language,
  withSeconds = false
): string {
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  return new Intl.DateTimeFormat(localeFor(language), {
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {})
  }).format(date)
}

export function formatDateLong(value: Date, language: Language): string {
  return formatDate(value, language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

export function weekdayNarrow(value: Date, language: Language): string {
  return formatDate(value, language, { weekday: 'narrow' })
}

export function startOfDay(value: Date | number): Date {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date
}

export function addDays(value: Date, days: number): Date {
  const date = new Date(value)
  date.setDate(date.getDate() + days)
  return date
}

export function dayKey(value: Date | number | string): string {
  const date = new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isSameDay(a: Date | number | string, b: Date | number | string): boolean {
  return dayKey(a) === dayKey(b)
}

export function minutesBetween(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60_000))
}
