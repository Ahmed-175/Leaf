import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties, JSX } from 'react'
import type { LeafData } from '@shared/types'
import {
  addDays,
  dayKey,
  formatCompactDuration,
  formatDate,
  formatDateLong,
  startOfDay
} from '../lib/format'
import { countLabel } from '../lib/i18n'
import {
  availableActivityYears,
  computeYearActivity,
  heatLevel
} from '../lib/stats'
import type { HeatDay } from '../lib/stats'
import { useNow } from '../lib/useNow'
import { useApp } from '../store/AppContext'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from './Icon'

interface ActivityHeatmapProps {
  data: LeafData
}

const heatVars = {
  '--heat-cell': 'clamp(9px, 1vw, 12px)',
  '--heat-gap': '3px'
} as CSSProperties

/**
 * GitHub-style calendar of daily focus time. The grid is ordered in weekly
 * columns and follows the document direction, so it reads naturally in both
 * English (left to right) and Arabic (right to left).
 */
export function ActivityHeatmap({ data }: ActivityHeatmapProps): JSX.Element {
  const { lang, t } = useApp()
  const now = useNow(data.activeTimer ? 30_000 : 300_000)
  const currentYear = new Date(now).getFullYear()
  const years = useMemo(() => availableActivityYears(data, now), [data, now])
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [hoverKey, setHoverKey] = useState<string | null>(null)
  const [pickedKey, setPickedKey] = useState<string | null>(null)

  useEffect(() => {
    if (!years.includes(selectedYear)) setSelectedYear(currentYear)
  }, [years, selectedYear, currentYear])

  useEffect(() => {
    setPickedKey(null)
    setHoverKey(null)
  }, [selectedYear])

  const activity = useMemo(
    () => computeYearActivity(data, selectedYear, now),
    [data, selectedYear, now]
  )

  const calendar = useMemo(() => {
    const first = startOfDay(new Date(selectedYear, 0, 1))
    const last = startOfDay(new Date(selectedYear, 11, 31))
    const gridStart = addDays(first, -first.getDay())
    const gridEnd = addDays(last, 6 - last.getDay())
    const weeks =
      Math.round((gridEnd.getTime() - gridStart.getTime()) / (7 * 86_400_000)) + 1
    const byKey = new Map(activity.days.map((day) => [day.key, day]))
    const columns: Array<Array<HeatDay | null>> = []
    const monthLabels: Array<{ week: number; label: string }> = []
    let lastMonth = -1

    for (let week = 0; week < weeks; week += 1) {
      const column: Array<HeatDay | null> = []
      for (let weekday = 0; weekday < 7; weekday += 1) {
        const date = addDays(gridStart, week * 7 + weekday)
        if (date.getFullYear() !== selectedYear) {
          column.push(null)
          continue
        }
        const day = byKey.get(dayKey(date)) ?? null
        column.push(day)
        if (day && day.date.getDate() === 1 && day.date.getMonth() !== lastMonth) {
          lastMonth = day.date.getMonth()
          monthLabels.push({
            week,
            label: formatDate(day.date, lang, { month: 'short' })
          })
        }
      }
      columns.push(column)
    }

    const weekdayLabels = Array.from({ length: 7 }, (_, weekday) => {
      if (weekday !== 1 && weekday !== 3 && weekday !== 5) return ''
      const date = addDays(gridStart, weekday)
      return lang === 'ar'
        ? formatDate(date, lang, { weekday: 'narrow' })
        : formatDate(date, lang, { weekday: 'short' })
    })

    return { weeks, columns, monthLabels, weekdayLabels }
  }, [activity, selectedYear, lang])

  const currentIndex = years.indexOf(selectedYear)
  const previousYear = currentIndex > 0 ? years[currentIndex - 1] : null
  const nextYear =
    currentIndex >= 0 && currentIndex < years.length - 1
      ? years[currentIndex + 1]
      : null

  const todayKey = dayKey(now)
  const displayDay = (() => {
    const active = pickedKey ?? hoverKey
    if (active) {
      const found = activity.days.find((day) => day.key === active)
      if (found) return found
    }
    return (
      activity.days.find((day) => day.key === todayKey) ??
      activity.days[0] ??
      null
    )
  })()

  const gridStyle: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: `1.75rem repeat(${calendar.weeks}, var(--heat-cell))`,
    gridTemplateRows: `1rem repeat(7, var(--heat-cell))`,
    columnGap: 'var(--heat-gap)',
    rowGap: 'var(--heat-gap)'
  }

  const summary =
    activity.totalMs > 0
      ? t('yearSummary', {
          time: formatCompactDuration(activity.totalMs, lang),
          days: countLabel(activity.activeDays, lang, 'days')
        })
      : t('noFocusYear', { year: selectedYear })

  return (
    <section
      className="panel p-4 sm:p-5"
      style={heatVars}
      aria-label={t('focusActivity')}
      data-testid="heatmap"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CalendarIcon size={14} className="text-muted" />
            <h2 className="meta-label">{t('focusActivity')}</h2>
          </div>
          <p className="mt-1.5 text-[0.66rem] leading-relaxed text-faint">
            {t('focusActivityHint')}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn btn-ghost btn-icon h-7 w-7"
            onClick={() => previousYear && setSelectedYear(previousYear)}
            disabled={previousYear === null}
            aria-label={t('previousYear')}
            title={t('previousYear')}
          >
            <ChevronLeftIcon size={14} className="flip-rtl" />
          </button>
          <span
            className="mono-number min-w-12 text-center text-[0.78rem] font-medium"
            data-testid="heatmap-year"
          >
            {selectedYear}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-icon h-7 w-7"
            onClick={() => nextYear && setSelectedYear(nextYear)}
            disabled={nextYear === null}
            aria-label={t('nextYear')}
            title={t('nextYear')}
          >
            <ChevronRightIcon size={14} className="flip-rtl" />
          </button>
        </div>
      </div>

      <p className="mt-4 text-[0.64rem] text-muted">{summary}</p>

      <div className="mt-3 overflow-x-auto pb-1">
        <div className="w-max pe-3" style={gridStyle}>
          {calendar.monthLabels.map(({ week, label }) => (
            <div
              key={`${week}-${label}`}
              className="justify-self-start whitespace-nowrap text-[0.55rem] uppercase tracking-wide leading-none text-faint"
              style={{ gridColumn: week + 2, gridRow: 1 }}
              aria-hidden="true"
            >
              {label}
            </div>
          ))}

          {calendar.weekdayLabels.map((label, weekday) => (
            <div
              key={`weekday-${weekday}`}
              className="flex items-center justify-end pe-1 text-[0.52rem] uppercase tracking-wide text-faint"
              style={{ gridColumn: 1, gridRow: weekday + 2 }}
              aria-hidden="true"
            >
              {label}
            </div>
          ))}

          {calendar.columns.map((column, week) =>
            column.map((day, weekday) => {
              if (!day) {
                return (
                  <span
                    key={`empty-${week}-${weekday}`}
                    aria-hidden="true"
                    style={{ gridColumn: week + 2, gridRow: weekday + 2 }}
                  />
                )
              }

              const level = heatLevel(day.ms)
              const isToday = day.key === todayKey
              const isPicked = pickedKey === day.key
              const time =
                day.ms > 0 ? formatCompactDuration(day.ms, lang) : t('noFocusDay')
              const sessions = countLabel(day.sessions, lang, 'sessions')
              const label = t('heatmapDay', {
                date: formatDateLong(day.date, lang),
                time,
                sessions
              })

              return (
                <button
                  key={day.key}
                  type="button"
                  data-heat-date={day.key}
                  data-level={level}
                  className={`heat-cell${isToday ? ' heat-today' : ''}${
                    isPicked ? ' heat-selected' : ''
                  }`}
                  style={{ gridColumn: week + 2, gridRow: weekday + 2 }}
                  title={label}
                  aria-label={label}
                  aria-pressed={isPicked}
                  onClick={() =>
                    setPickedKey((previous) => (previous === day.key ? null : day.key))
                  }
                  onMouseEnter={() => setHoverKey(day.key)}
                  onMouseLeave={() =>
                    setHoverKey((previous) => (previous === day.key ? null : previous))
                  }
                  onFocus={() => setHoverKey(day.key)}
                  onBlur={() =>
                    setHoverKey((previous) => (previous === day.key ? null : previous))
                  }
                />
              )
            })
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-3">
        {displayDay ? (
          <div
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.64rem]"
            data-testid="heatmap-detail"
          >
            <span className="font-medium text-ink">
              {formatDateLong(displayDay.date, lang)}
            </span>
            <span className="text-faint" aria-hidden="true">
              ·
            </span>
            <span className={displayDay.ms > 0 ? 'text-muted' : 'text-faint'}>
              {displayDay.ms > 0
                ? formatCompactDuration(displayDay.ms, lang)
                : t('noFocusDay')}
            </span>
            {displayDay.ms > 0 ? (
              <>
                <span className="text-faint" aria-hidden="true">
                  ·
                </span>
                <span className="text-muted">
                  {countLabel(displayDay.sessions, lang, 'sessions')}
                </span>
              </>
            ) : null}
          </div>
        ) : (
          <span aria-hidden="true" />
        )}

        <div className="flex items-center gap-1.5 text-[0.58rem] text-faint">
          <span>{t('less')}</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className="heat-cell"
              data-level={level}
              style={{ width: 10, height: 10 }}
              aria-hidden="true"
            />
          ))}
          <span>{t('more')}</span>
        </div>
      </div>
    </section>
  )
}
