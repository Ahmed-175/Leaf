import type { JSX } from 'react'
import type { Stats } from '../lib/stats'
import { progressColorStyle } from '../lib/data'
import { formatCompactDuration, formatDate } from '../lib/format'
import { useApp } from '../store/AppContext'
import { ChartIcon, FolderIcon } from './Icon'
import { ProgressBar } from './ui/Progress'

export function StatsPanel({ stats }: { stats: Stats }): JSX.Element {
  const { lang, t, navigate } = useApp()
  const maxMs = stats.activity.reduce((max, bucket) => Math.max(max, bucket.ms), 0)
  const hasActivity = stats.activity.some((bucket) => bucket.ms > 0)
  const todayKey = stats.activity[stats.activity.length - 1]?.key

  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <ChartIcon size={14} className="text-muted" />
            <h2 className="meta-label">{t('activity')}</h2>
          </div>
          <div className="text-end">
            <div className="mono-number text-[0.78rem] font-medium">
              {formatCompactDuration(stats.weekMs, lang)}
            </div>
            <div className="mt-0.5 text-[0.58rem] text-faint">{t('last7Days')}</div>
          </div>
        </div>

        <div
          className="mt-4 flex h-24 items-end gap-1"
          role="img"
          aria-label={t('activity')}
        >
          {stats.activity.map((bucket) => {
            const ratio = maxMs > 0 ? bucket.ms / maxMs : 0
            const height = bucket.ms > 0 ? Math.max(3, ratio * 100) : 2
            const isToday = bucket.key === todayKey
            return (
              <div
                key={bucket.key}
                className="flex h-full flex-1 items-end"
                title={`${formatDate(bucket.date, lang, {
                  day: 'numeric',
                  month: 'short'
                })} · ${formatCompactDuration(bucket.ms, lang)}`}
              >
                <div
                  className={`w-full transition-colors ${
                    bucket.ms > 0
                      ? isToday
                        ? 'bg-ink'
                        : 'bg-strong hover:bg-ink'
                      : 'bg-strong'
                  }`}
                  style={{ height: `${height}%` }}
                />
              </div>
            )
          })}
        </div>

        <div className="mt-2 flex justify-between text-[0.55rem] text-faint">
          <span>{formatDate(stats.activity[0]?.date ?? new Date(), lang)}</span>
          <span>{t('today')}</span>
        </div>

        {!hasActivity ? (
          <p className="mt-3 border-t border-line pt-3 text-[0.68rem] leading-relaxed text-faint">
            {t('noActivity')}
          </p>
        ) : null}
      </section>

      <section className="panel p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderIcon size={14} className="text-muted" />
            <h2 className="meta-label">{t('majorProgress')}</h2>
          </div>
          <span className="mono-number text-[0.7rem] text-muted">{stats.overall.percent}%</span>
        </div>

        <div className="mt-3" style={progressColorStyle(stats.overall.percent)}>
          <ProgressBar
            percent={stats.overall.percent}
            tone="completion"
            label={t('overallProgress')}
          />
        </div>

        {stats.roots.length === 0 ? (
          <p className="mt-4 text-[0.7rem] text-faint">{t('noNodes')}</p>
        ) : (
          <div className="mt-4 space-y-3.5">
            {stats.roots.map((root) => (
              <button
                key={root.id}
                type="button"
                className="group block w-full text-start"
                onClick={() => navigate(root.id)}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-[0.74rem] font-medium text-muted transition-colors group-hover:text-ink">
                    {root.title}
                  </span>
                  <span className="mono-number shrink-0 text-[0.62rem] text-faint">
                    {root.percent}%
                  </span>
                </div>
                <div className="mt-1.5" style={progressColorStyle(root.percent)}>
                  <ProgressBar
                    percent={root.percent}
                    tone="completion"
                    label={t('progressOf', {
                      done: root.completed,
                      total: root.total
                    })}
                  />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
