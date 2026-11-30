import type { CSSProperties } from 'react'
import type { LeafData, LeafNode, ProgressInfo, TimeSession } from '@shared/types'

export function isAtomic(node: LeafNode): boolean {
  return node.childIds.length === 0
}

export function percentOf(completed: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((completed / total) * 100)
}

function nodesInPostOrder(data: LeafData): string[] {
  const order: string[] = []
  const stack = [...data.rootIds]
  while (stack.length > 0) {
    const id = stack.pop() as string
    const node = data.nodes[id]
    if (!node) continue
    order.push(id)
    for (let index = node.childIds.length - 1; index >= 0; index -= 1) {
      stack.push(node.childIds[index])
    }
  }
  return order
}

export function computeProgress(data: LeafData): Record<string, ProgressInfo> {
  const order = nodesInPostOrder(data)
  const progress: Record<string, ProgressInfo> = {}
  for (let index = order.length - 1; index >= 0; index -= 1) {
    const node = data.nodes[order[index]]
    if (!node) continue
    if (node.childIds.length === 0) {
      const completed = node.completed ? 1 : 0
      progress[node.id] = { total: 1, completed, percent: completed * 100 }
      continue
    }
    let total = 0
    let completed = 0
    for (const childId of node.childIds) {
      const child = progress[childId]
      if (!child) continue
      total += child.total
      completed += child.completed
    }
    progress[node.id] = { total, completed, percent: percentOf(completed, total) }
  }
  return progress
}

export function directTime(node: LeafNode): number {
  return node.sessions.reduce(
    (total, session) => total + (Number.isFinite(session.durationMs) ? session.durationMs : 0),
    0
  )
}

export interface NodeTime {
  direct: number
  total: number
}

export function computeTimeTotals(data: LeafData): Record<string, NodeTime> {
  const order = nodesInPostOrder(data)
  const times: Record<string, NodeTime> = {}
  for (let index = order.length - 1; index >= 0; index -= 1) {
    const node = data.nodes[order[index]]
    if (!node) continue
    const own = directTime(node)
    let total = own
    for (const childId of node.childIds) {
      total += times[childId]?.total ?? 0
    }
    times[node.id] = { direct: own, total }
  }
  return times
}

export function parentMap(data: LeafData): Record<string, string | null> {
  const parents: Record<string, string | null> = {}
  for (const rootId of data.rootIds) parents[rootId] = null
  for (const node of Object.values(data.nodes)) {
    for (const childId of node.childIds) parents[childId] = node.id
  }
  return parents
}

export function nodePath(data: LeafData, nodeId: string | null): LeafNode[] {
  if (!nodeId) return []
  const parents = parentMap(data)
  const path: LeafNode[] = []
  let current: string | null = nodeId
  const guard = new Set<string>()
  while (current) {
    if (guard.has(current)) break
    guard.add(current)
    const node = data.nodes[current]
    if (!node) break
    path.push(node)
    current = parents[current] ?? null
  }
  return path.reverse()
}

export function siblingIds(data: LeafData, parentId: string | null): string[] {
  if (!parentId) return data.rootIds
  return data.nodes[parentId]?.childIds ?? []
}

export interface FlatNode {
  id: string
  depth: number
}

export function flattenTree(data: LeafData): FlatNode[] {
  const result: FlatNode[] = []
  const walk = (ids: string[], depth: number): void => {
    for (const id of ids) {
      const node = data.nodes[id]
      if (!node) continue
      result.push({ id, depth })
      walk(node.childIds, depth + 1)
    }
  }
  walk(data.rootIds, 0)
  return result
}

export function subtreeIds(data: LeafData, nodeId: string): string[] {
  const result: string[] = []
  const stack = [nodeId]
  while (stack.length > 0) {
    const id = stack.pop() as string
    const node = data.nodes[id]
    if (!node) continue
    result.push(id)
    stack.push(...node.childIds)
  }
  return result
}

export function isDescendant(data: LeafData, ancestorId: string, nodeId: string): boolean {
  if (ancestorId === nodeId) return true
  return subtreeIds(data, ancestorId).includes(nodeId)
}

export function isSubtreeActiveTimer(data: LeafData, nodeId: string): boolean {
  if (!data.activeTimer) return false
  return subtreeIds(data, nodeId).includes(data.activeTimer.nodeId)
}

export function sessionCount(node: LeafNode): number {
  return node.sessions.length
}

export function sortedSessions(node: LeafNode): TimeSession[] {
  return [...node.sessions].sort(
    (a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt)
  )
}

export function progressHue(percent: number): number {
  return Math.max(0, Math.min(100, percent)) * 1.18
}

export function progressColorStyle(percent: number): CSSProperties {
  return {
    '--node-progress': `hsl(${progressHue(percent).toFixed(1)} 58% var(--progress-lightness))`
  } as CSSProperties
}

export function completionColor(percent: number): string {
  return `hsl(${progressHue(percent).toFixed(1)} 58% 42%)`
}
