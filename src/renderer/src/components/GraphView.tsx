import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { JSX, KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import {
  GRAPH_NODE_HEIGHT,
  GRAPH_NODE_WIDTH,
  layoutGraph
} from '../lib/graph'
import { completionColor } from '../lib/data'
import { formatCompactDuration } from '../lib/format'
import { useApp } from '../store/AppContext'
import { FitIcon, GraphIcon, ResetIcon, ZoomInIcon, ZoomOutIcon } from './Icon'
import { NodeInspector } from './NodeInspector'

interface ViewState {
  x: number
  y: number
  k: number
}

const MIN_K = 0.18
const MAX_K = 2.6

function clampScale(value: number): number {
  return Math.min(MAX_K, Math.max(MIN_K, value))
}

export function GraphView(): JSX.Element {
  const {
    data,
    progress,
    timeTotals,
    lang,
    t,
    navigate,
    currentNodeId
  } = useApp()
  const rtl = lang === 'ar'
  const layout = useMemo(() => layoutGraph(data, rtl), [data, rtl])
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState<ViewState>({ x: 0, y: 0, k: 1 })
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    currentNodeId && data.nodes[currentNodeId] ? currentNodeId : null
  )
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [panning, setPanning] = useState(false)
  const fitRef = useRef(false)
  const countRef = useRef(0)
  const panRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const update = (): void =>
      setSize({ w: element.clientWidth, h: element.clientHeight })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (selectedId && !data.nodes[selectedId]) setSelectedId(null)
  }, [data.nodes, selectedId])

  const fit = useCallback((): void => {
    if (size.w <= 0 || size.h <= 0) return
    const width = Math.max(1, layout.maxX - layout.minX)
    const height = Math.max(1, layout.maxY - layout.minY)
    const scale = clampScale(
      Math.min((size.w - 110) / width, (size.h - 150) / height, 1.25)
    )
    const centerX = (layout.minX + layout.maxX) / 2
    const centerY = (layout.minY + layout.maxY) / 2
    setView({
      k: scale,
      x: size.w / 2 - centerX * scale,
      y: size.h / 2 - centerY * scale
    })
  }, [layout, size.h, size.w])

  useEffect(() => {
    const count = layout.nodes.length
    if (size.w === 0 || size.h === 0 || count === 0) return
    if (!fitRef.current || countRef.current !== count) {
      fit()
      fitRef.current = true
      countRef.current = count
    }
  }, [fit, layout.nodes.length, size.h, size.w])

  const reset = useCallback((): void => {
    if (size.w <= 0 || size.h <= 0) return
    const centerX = (layout.minX + layout.maxX) / 2
    const centerY = (layout.minY + layout.maxY) / 2
    setView({ k: 1, x: size.w / 2 - centerX, y: size.h / 2 - centerY })
  }, [layout, size.h, size.w])

  const zoomBy = useCallback(
    (factor: number): void => {
      setView((current) => {
        const k = clampScale(current.k * factor)
        const ratio = k / current.k
        const cx = size.w / 2
        const cy = size.h / 2
        return {
          k,
          x: cx - (cx - current.x) * ratio,
          y: cy - (cy - current.y) * ratio
        }
      })
    },
    [size.h, size.w]
  )

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const onWheel = (event: WheelEvent): void => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const px = event.clientX - rect.left
      const py = event.clientY - rect.top
      const factor = Math.exp(-event.deltaY * 0.0016)
      setView((current) => {
        const k = clampScale(current.k * factor)
        const ratio = k / current.k
        return {
          k,
          x: px - (px - current.x) * ratio,
          y: py - (py - current.y) * ratio
        }
      })
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [])

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>): void => {
    if (event.button !== 0) return
    if ((event.target as Element).closest('[data-graph-node]')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: view.x,
      originY: view.y
    }
    setPanning(true)
  }

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>): void => {
    const pan = panRef.current
    if (!pan || pan.pointerId !== event.pointerId) return
    setView((current) => ({
      ...current,
      x: pan.originX + (event.clientX - pan.startX),
      y: pan.originY + (event.clientY - pan.startY)
    }))
  }

  const endPan = (event: ReactPointerEvent<SVGSVGElement>): void => {
    const pan = panRef.current
    if (!pan || pan.pointerId !== event.pointerId) return
    panRef.current = null
    setPanning(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  if (data.rootIds.length === 0) {
    return (
      <div className="graph-grid flex h-full items-center justify-center px-6">
        <div className="max-w-sm text-center">
          <GraphIcon size={30} className="mx-auto text-muted" />
          <h2 className="mt-4 text-[1.1rem] font-semibold tracking-[-0.02em]">
            {t('graphEmptyTitle')}
          </h2>
          <p className="mt-2 text-[0.78rem] leading-relaxed text-muted">{t('graphEmptyBody')}</p>
          <button
            type="button"
            className="btn btn-primary mt-5"
            onClick={() => navigate(null)}
          >
            {t('workspace')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0">
      <div
        ref={containerRef}
        className={`graph-grid relative min-w-0 flex-1 overflow-hidden ${
          panning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <svg
          data-testid="graph-svg"
          className="h-full w-full touch-none select-none"
          role="application"
          aria-label={t('graph')}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPan}
          onPointerCancel={endPan}
        >
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            <g aria-hidden="true">
              {layout.edges.map((edge) => (
                <line
                  key={edge.id}
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke="rgb(var(--line-strong))"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>

            {layout.nodes.map((position) => {
              const node = data.nodes[position.id]
              if (!node) return null
              const info = progress[node.id] ?? { total: 0, completed: 0, percent: 0 }
              const time = timeTotals[node.id] ?? { direct: 0, total: 0 }
              const atomic = node.childIds.length === 0
              const selected = selectedId === node.id
              const hovered = hoveredId === node.id
              const active = data.activeTimer?.nodeId === node.id
              const meta = atomic
                ? node.completed
                  ? t('completed')
                  : t('incomplete')
                : `${info.completed}/${info.total}`
              const accent = completionColor(info.percent)

              const onKeyDown = (event: KeyboardEvent<SVGGElement>): void => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setSelectedId(node.id)
                }
              }

              return (
                <g
                  key={node.id}
                  data-graph-node={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.title} · ${info.percent}%`}
                  transform={`translate(${position.x} ${position.y})`}
                  className="cursor-pointer"
                  onPointerDown={(event) => event.stopPropagation()}
                  onPointerEnter={() => setHoveredId(node.id)}
                  onPointerLeave={() => setHoveredId((current) => (current === node.id ? null : current))}
                  onClick={(event) => {
                    event.stopPropagation()
                    setSelectedId(node.id)
                  }}
                  onDoubleClick={() => navigate(node.id)}
                  onKeyDown={onKeyDown}
                >
                  <title>{`${node.title} · ${info.percent}%`}</title>
                  <rect
                    x={-GRAPH_NODE_WIDTH / 2}
                    y={-GRAPH_NODE_HEIGHT / 2}
                    width={GRAPH_NODE_WIDTH}
                    height={GRAPH_NODE_HEIGHT}
                    rx={2}
                    style={{
                      fill: hovered ? 'rgb(var(--raised))' : 'rgb(var(--surface))',
                      stroke: selected ? 'rgb(var(--ink))' : 'rgb(var(--line-strong))'
                    }}
                    strokeWidth={selected ? 1.6 : 1}
                  />
                  <rect
                    x={rtl ? GRAPH_NODE_WIDTH / 2 - 3 : -GRAPH_NODE_WIDTH / 2}
                    y={-GRAPH_NODE_HEIGHT / 2}
                    width={3}
                    height={GRAPH_NODE_HEIGHT}
                    rx={1}
                    style={{ fill: accent }}
                  />
                  {active ? (
                    <circle
                      cx={rtl ? -GRAPH_NODE_WIDTH / 2 + 10 : GRAPH_NODE_WIDTH / 2 - 10}
                      cy={-GRAPH_NODE_HEIGHT / 2 + 10}
                      r={2.5}
                      style={{ fill: 'rgb(var(--ink))' }}
                      className="animate-soft-pulse"
                    />
                  ) : null}
                  <foreignObject
                    x={-GRAPH_NODE_WIDTH / 2}
                    y={-GRAPH_NODE_HEIGHT / 2}
                    width={GRAPH_NODE_WIDTH}
                    height={GRAPH_NODE_HEIGHT}
                  >
                    <div
                      className="flex h-full flex-col justify-center px-3"
                      style={{ pointerEvents: 'none' }}
                    >
                      <div className="truncate text-[0.72rem] font-medium leading-tight text-ink">
                        {node.title}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[0.57rem] text-muted">
                        <span className="truncate">{meta}</span>
                        <span className="mono-number shrink-0">
                          {formatCompactDuration(time.total, lang)}
                        </span>
                      </div>
                    </div>
                  </foreignObject>
                </g>
              )
            })}
          </g>
        </svg>

        <div className="pointer-events-none absolute start-4 top-4 z-10 flex items-center gap-2">
          <div className="pointer-events-auto flex items-center border border-line bg-paper/95 shadow-sm backdrop-blur-sm">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center border-e border-line text-muted transition-colors hover:bg-raised hover:text-ink"
              onClick={() => zoomBy(1.22)}
              aria-label={t('zoomIn')}
              title={t('zoomIn')}
            >
              <ZoomInIcon size={15} />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center border-e border-line text-muted transition-colors hover:bg-raised hover:text-ink"
              onClick={() => zoomBy(1 / 1.22)}
              aria-label={t('zoomOut')}
              title={t('zoomOut')}
            >
              <ZoomOutIcon size={15} />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center border-e border-line text-muted transition-colors hover:bg-raised hover:text-ink"
              onClick={fit}
              aria-label={t('fit')}
              title={t('fit')}
            >
              <FitIcon size={15} />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center text-muted transition-colors hover:bg-raised hover:text-ink"
              onClick={reset}
              aria-label={t('resetView')}
              title={t('resetView')}
            >
              <ResetIcon size={15} />
            </button>
          </div>
          <span className="mono-number pointer-events-none border border-line bg-paper/95 px-2 py-1 text-[0.58rem] text-muted">
            {Math.round(view.k * 100)}%
          </span>
        </div>

        <div className="pointer-events-none absolute end-4 top-4 z-10 hidden items-center gap-2 border border-line bg-paper/95 px-2.5 py-1.5 text-[0.58rem] text-muted backdrop-blur-sm lg:flex">
          <span>0%</span>
          <span
            className="h-1.5 w-16"
            style={{
              background:
                'linear-gradient(to right, hsl(0 58% 45%), hsl(59 58% 45%), hsl(118 58% 45%))'
            }}
          />
          <span>100%</span>
          <span className="ms-1 text-faint">{t('graphLegend')}</span>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
          <span className="border border-line bg-paper/90 px-2.5 py-1 text-[0.58rem] text-faint backdrop-blur-sm">
            {t('graphHint')}
          </span>
        </div>
      </div>

      {selectedId ? (
        <div className="hidden w-[310px] shrink-0 md:block">
          <NodeInspector nodeId={selectedId} onClose={() => setSelectedId(null)} />
        </div>
      ) : null}
    </div>
  )
}
