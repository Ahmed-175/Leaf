import type { LeafData } from '@shared/types'

export const GRAPH_NODE_WIDTH = 172
export const GRAPH_NODE_HEIGHT = 58

const X_GAP = 208
const Y_GAP = 112

export interface GraphNodeLayout {
  id: string
  x: number
  y: number
  depth: number
}

export interface GraphEdgeLayout {
  id: string
  from: string
  to: string
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface GraphLayout {
  nodes: GraphNodeLayout[]
  edges: GraphEdgeLayout[]
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function layoutGraph(data: LeafData, rtl: boolean): GraphLayout {
  const positions = new Map<string, { x: number; y: number; depth: number }>()
  let nextLeaf = 0

  const place = (id: string, depth: number): number => {
    const node = data.nodes[id]
    if (!node) return 0
    const children = node.childIds.filter((childId) => Boolean(data.nodes[childId]))
    let x: number

    if (children.length === 0) {
      x = nextLeaf * X_GAP
      nextLeaf += 1
    } else {
      const childXs = children.map((childId) => place(childId, depth + 1))
      x = (childXs[0] + childXs[childXs.length - 1]) / 2
    }

    positions.set(id, { x, y: depth * Y_GAP, depth })
    return x
  }

  for (const rootId of data.rootIds) place(rootId, 0)

  const logical = Array.from(positions.entries())
  const maxLogicalX = logical.reduce((max, entry) => Math.max(max, entry[1].x), 0)

  const nodes: GraphNodeLayout[] = logical.map(([id, position]) => ({
    id,
    x: rtl ? maxLogicalX - position.x : position.x,
    y: position.y,
    depth: position.depth
  }))

  const byId = new Map(nodes.map((node) => [node.id, node]))
  const edges: GraphEdgeLayout[] = []
  for (const [id, position] of logical) {
    const node = data.nodes[id]
    if (!node) continue
    const parent = byId.get(id)
    if (!parent) continue
    for (const childId of node.childIds) {
      const child = byId.get(childId)
      if (!child) continue
      const x1 = parent.x
      const y1 = position.y + GRAPH_NODE_HEIGHT / 2
      const x2 = child.x
      const y2 = child.y - GRAPH_NODE_HEIGHT / 2
      edges.push({ id: `${id}:${childId}`, from: id, to: childId, x1, y1, x2, y2 })
    }
  }

  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY

  for (const node of nodes) {
    minX = Math.min(minX, node.x - GRAPH_NODE_WIDTH / 2)
    maxX = Math.max(maxX, node.x + GRAPH_NODE_WIDTH / 2)
    minY = Math.min(minY, node.y - GRAPH_NODE_HEIGHT / 2)
    maxY = Math.max(maxY, node.y + GRAPH_NODE_HEIGHT / 2)
  }

  if (nodes.length === 0) {
    minX = 0
    minY = 0
    maxX = 0
    maxY = 0
  }

  return { nodes, edges, minX, minY, maxX, maxY }
}
