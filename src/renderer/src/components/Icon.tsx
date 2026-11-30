import type { JSX, SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Icon({ size = 16, children, ...props }: IconProps): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

export function LeafMark({ size = 20, ...props }: IconProps): JSX.Element {
  return (
    <Icon size={size} {...props}>
      <path d="M5 19C5 11.5 10 5.5 20 4c-.5 10-6 15-13.5 15H5Z" />
      <path d="M5 19c3.2-4.3 7-7.4 11.2-9.2" />
    </Icon>
  )
}

export function ListTreeIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M5 4v16" />
      <path d="M5 8h5a3 3 0 0 1 3 3v9" />
      <path d="M5 16h3" />
      <path d="M13 20h6" />
      <path d="M13 8h6" />
    </Icon>
  )
}

export function GraphIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="5" cy="6" r="2.2" />
      <circle cx="19" cy="6" r="2.2" />
      <circle cx="12" cy="18" r="2.2" />
      <path d="M7.2 6h9.6M6.2 8l4.6 8M17.8 8l-4.6 8" />
    </Icon>
  )
}

export function PlusIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  )
}

export function MinusIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M5 12h14" />
    </Icon>
  )
}

export function CheckIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="m5 12 4.5 4.5L19 7" />
    </Icon>
  )
}

export function XIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Icon>
  )
}

export function ChevronLeftIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="m15 18-6-6 6-6" />
    </Icon>
  )
}

export function ChevronRightIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="m9 18 6-6-6-6" />
    </Icon>
  )
}

export function ChevronDownIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  )
}

export function MoreIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="12" cy="5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function PencilIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="m4 20 4.2-1 10.6-10.6a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z" />
      <path d="m14.5 6.5 3 3" />
    </Icon>
  )
}

export function TrashIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" />
      <path d="M10 11v6M14 11v6" />
    </Icon>
  )
}

export function MoveIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M5 5v5a3 3 0 0 0 3 3h11" />
      <path d="m16 10 3 3-3 3" />
    </Icon>
  )
}

export function GripIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="9" cy="7" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="7" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="17" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="17" r="1" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function SettingsIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="9" cy="6" r="2" fill="var(--paper)" />
      <circle cx="15" cy="12" r="2" fill="var(--paper)" />
      <circle cx="8" cy="18" r="2" fill="var(--paper)" />
    </Icon>
  )
}

export function SunIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
    </Icon>
  )
}

export function MoonIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M20 15.2A8.2 8.2 0 0 1 8.8 4a8.2 8.2 0 1 0 11.2 11.2Z" />
    </Icon>
  )
}

export function PlayIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="m8 5 11 7-11 7V5Z" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function PauseIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <rect x="7" y="5" width="3.5" height="14" fill="currentColor" stroke="none" />
      <rect x="14" y="5" width="3.5" height="14" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function StopIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <rect x="6" y="6" width="12" height="12" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function ResetIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M4 5v5h5" />
      <path d="M5.1 15a7 7 0 1 0 .4-6" />
    </Icon>
  )
}

export function TimerIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2M9 2h6M12 2v3" />
    </Icon>
  )
}

export function HourglassIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" />
    </Icon>
  )
}

export function ClockIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </Icon>
  )
}

export function ImageIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m5 18 5-5 3.5 3.5L17 13l2.5 5" />
    </Icon>
  )
}

export function UploadIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M12 16V4M7 9l5-5 5 5" />
      <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </Icon>
  )
}

export function DownloadIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M12 4v12M7 11l5 5 5-5" />
      <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </Icon>
  )
}

export function ZoomInIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5M10.5 7.5v6M7.5 10.5h6" />
    </Icon>
  )
}

export function ZoomOutIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5M7.5 10.5h6" />
    </Icon>
  )
}

export function FitIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5" />
    </Icon>
  )
}

export function ArrowUpRightIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M7 17 17 7M8 7h9v9" />
    </Icon>
  )
}

export function ArrowLeftIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M20 12H4M10 6l-6 6 6 6" />
    </Icon>
  )
}

export function CheckCircleIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8 12 2.7 2.7L16.5 9" />
    </Icon>
  )
}

export function CircleIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
    </Icon>
  )
}

export function ChevronUpIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="m6 15 6-6 6 6" />
    </Icon>
  )
}

export function AlertIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M12 3.5 21 20H3L12 3.5Z" />
      <path d="M12 9v4.5M12 17h.01" />
    </Icon>
  )
}

export function InfoIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </Icon>
  )
}

export function FolderIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M3.5 6.5h6l2 2.5h9v9a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3.5 18V6.5Z" />
      <path d="M3.5 9h17" />
    </Icon>
  )
}

export function NodeIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <rect x="4" y="3.5" width="16" height="7" />
      <path d="M12 10.5v5M7.5 20.5h9M12 15.5v5" />
    </Icon>
  )
}

export function CalendarIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15" />
      <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" />
    </Icon>
  )
}

export function ChartIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M4 20V9M10 20V4M16 20v-7M22 20H2" />
    </Icon>
  )
}

export function InboxIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M4.6 5.2 2.6 12v5.5A1.5 1.5 0 0 0 4.1 19h15.8a1.5 1.5 0 0 0 1.5-1.5V12l-2-6.8A1.5 1.5 0 0 0 18 4H6a1.5 1.5 0 0 0-1.4 1.2Z" />
      <path d="M2.6 12h5l1.7 2.5h5.4L16.4 12h5" />
    </Icon>
  )
}

export function SearchIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </Icon>
  )
}

export function TypeIcon(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M5 6V4h14v2M12 4v16M8.5 20h7" />
    </Icon>
  )
}
