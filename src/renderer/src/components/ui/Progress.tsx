import type { CSSProperties, JSX } from 'react'

interface ProgressBarProps {
  percent: number
  className?: string
  tone?: 'ink' | 'completion'
  label?: string
}

export function ProgressBar({
  percent,
  className = '',
  tone = 'ink',
  label
}: ProgressBarProps): JSX.Element {
  const value = Math.max(0, Math.min(100, percent))
  return (
    <div
      className={`h-[3px] w-full overflow-hidden bg-line ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      aria-label={label}
    >
      <div
        className={`h-full transition-[width] duration-300 ${
          tone === 'completion' ? 'bg-[var(--node-progress)]' : 'bg-ink'
        }`}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

interface ProgressRingProps {
  percent: number
  size?: number
  label?: string
  className?: string
  style?: CSSProperties
}

export function ProgressRing({
  percent,
  size = 24,
  label,
  className = '',
  style
}: ProgressRingProps): JSX.Element {
  const value = Math.max(0, Math.min(100, percent))
  const radius = 9
  const circumference = 2 * Math.PI * radius
  const dash = (value / 100) * circumference
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      style={style}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      aria-label={label}
    >
      <circle
        cx="12"
        cy="12"
        r={radius}
        fill="none"
        stroke="rgb(var(--line-strong))"
        strokeWidth="2"
      />
      <circle
        cx="12"
        cy="12"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray={`${dash} ${circumference}`}
        strokeLinecap="butt"
        transform="rotate(-90 12 12)"
        className="transition-[stroke-dasharray] duration-300"
      />
    </svg>
  )
}

