import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import type { JSX, ReactNode } from 'react'
import type {
  ImportPending,
  LeafData,
  LeafNode,
  LoadWarning,
  ProgressInfo,
  Settings,
  TimeSession,
  TimerMode
} from '@shared/types'
import { createEmptyData } from '@shared/defaults'
import { normalizeSettings } from '@shared/validation'
import { applyAppearance } from '../lib/appearance'
import {
  computeProgress,
  computeTimeTotals,
  isDescendant,
  parentMap,
  subtreeIds
} from '../lib/data'
import type { NodeTime } from '../lib/data'
import { newId } from '../lib/id'
import { createTranslator } from '../lib/i18n'
import type { Translator } from '../lib/i18n'
import { sanitizeNote } from '../lib/sanitize'

export type View = 'workspace' | 'graph'
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
export type ToastKind = 'info' | 'success' | 'error'

export interface Toast {
  id: string
  kind: ToastKind
  message: string
}

interface AppContextValue {
  data: LeafData
  progress: Record<string, ProgressInfo>
  timeTotals: Record<string, NodeTime>
  lang: LeafData['settings']['language']
  dir: 'ltr' | 'rtl'
  t: Translator
  loading: boolean
  loadError: string | null
  warnings: LoadWarning[]
  dismissWarnings: () => void
  reload: () => void
  saveStatus: SaveStatus
  saveError: string | null
  retrySave: () => void
  dataPath: string
  toasts: Toast[]
  pushToast: (message: string, kind?: ToastKind) => void
  dismissToast: (id: string) => void
  view: View
  setView: (view: View) => void
  currentNodeId: string | null
  navigate: (nodeId: string | null) => void
  openInWorkspace: (nodeId: string | null) => void
  createNode: (parentId: string | null, title: string) => string | null
  updateNode: (
    nodeId: string,
    patch: Partial<Pick<LeafNode, 'title' | 'description' | 'coverImage'>>
  ) => void
  deleteNode: (nodeId: string) => void
  toggleComplete: (nodeId: string) => void
  moveNode: (nodeId: string, parentId: string | null, index?: number) => boolean
  addInboxItem: (title: string) => string | null
  organizeInboxItem: (nodeId: string, parentId: string | null, index?: number) => boolean
  startTimer: (nodeId: string, mode: TimerMode, targetMs?: number) => boolean
  pauseTimer: () => void
  resumeTimer: () => void
  stopTimer: () => void
  deleteSession: (nodeId: string, sessionId: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  exportBackup: () => Promise<void>
  importPending: ImportPending | null
  startImport: () => Promise<void>
  confirmImport: () => Promise<void>
  cancelImport: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

function nextTimestamp(previous: string): string {
  const previousMs = Date.parse(previous)
  const now = Date.now()
  return new Date(Number.isFinite(previousMs) ? Math.max(now, previousMs + 1) : now).toISOString()
}

function clampIndex(index: number | undefined, length: number): number {
  if (index === undefined || !Number.isFinite(index)) return length
  return Math.max(0, Math.min(Math.round(index), length))
}

export function AppProvider({ children }: { children: ReactNode }): JSX.Element {
  const [data, setDataState] = useState<LeafData>(() => createEmptyData())
  const dataRef = useRef(data)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<LoadWarning[]>([])
  const [dataPath, setDataPath] = useState('')
  const [view, setView] = useState<View>('workspace')
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [importPending, setImportPending] = useState<ImportPending | null>(null)

  const loadedRef = useRef(false)
  const skipSaveRef = useRef(true)
  const saveRequestRef = useRef(0)
  const finishingSignatureRef = useRef<string | null>(null)

  const lang = data.settings.language
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  const t = useMemo(() => createTranslator(lang), [lang])
  const progress = useMemo(() => computeProgress(data), [data])
  const timeTotals = useMemo(() => computeTimeTotals(data), [data])

  const applyData = useCallback((next: LeafData) => {
    dataRef.current = next
    setDataState(next)
  }, [])

  const commit = useCallback(
    (producer: LeafData | ((previous: LeafData) => LeafData)): boolean => {
      const previous = dataRef.current
      const next = typeof producer === 'function' ? producer(previous) : producer
      if (next === previous) return false
      dataRef.current = next
      setDataState(next)
      return true
    },
    []
  )

  const pushToast = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = newId()
    setToasts((current) => [...current, { id, kind, message }])
    window.setTimeout(
      () => setToasts((current) => current.filter((toast) => toast.id !== id)),
      kind === 'error' ? 7000 : 4200
    )
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  // Initial load.
  useEffect(() => {
    let alive = true
    window.leaf
      .load()
      .then((result) => {
        if (!alive) return
        dataRef.current = result.data
        setDataState(result.data)
        setDataPath(result.dataPath)
        setWarnings(result.warnings)
        setSaveStatus('saved')
        setLoading(false)
        loadedRef.current = true
        skipSaveRef.current = true
      })
      .catch((error: unknown) => {
        if (!alive) return
        setLoadError(error instanceof Error ? error.message : 'Could not load local data.')
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  // Apply language, direction, fonts, and theme.
  useEffect(() => {
    applyAppearance(data.settings)
  }, [data.settings])

  // Debounced automatic persistence.
  useEffect(() => {
    if (!loadedRef.current) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    const requestId = ++saveRequestRef.current
    const snapshot = data
    const timer = window.setTimeout(() => {
      setSaveStatus('saving')
      setSaveError(null)
      void window.leaf
        .save(snapshot)
        .then((result) => {
          if (requestId !== saveRequestRef.current) return
          if (result.ok) {
            setSaveStatus('saved')
          } else {
            setSaveStatus('error')
            setSaveError(result.error ?? t('genericError'))
          }
        })
        .catch((error: unknown) => {
          if (requestId !== saveRequestRef.current) return
          setSaveStatus('error')
          setSaveError(error instanceof Error ? error.message : t('genericError'))
        })
    }, 420)
    return () => window.clearTimeout(timer)
  }, [data, t])

  // Flush synchronously when the window closes or is hidden.
  useEffect(() => {
    const flush = (): void => {
      if (!loadedRef.current) return
      try {
        window.leaf.saveSync(dataRef.current)
      } catch {
        // The asynchronous save path reports failures in the interface.
      }
    }
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('beforeunload', flush)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  const finishTimer = useCallback(
    (when: number, automatic: boolean) => {
      const current = dataRef.current
      const timer = current.activeTimer
      if (!timer) return
      const elapsed =
        timer.accumulatedMs +
        (timer.running && timer.startedAt ? Math.max(0, when - timer.startedAt) : 0)
      const duration =
        timer.mode === 'countdown' && timer.targetMs
          ? Math.min(elapsed, timer.targetMs)
          : elapsed
      const stamp = nextTimestamp(current.updatedAt)
      let nodes = current.nodes
      if (duration > 0) {
        const session: TimeSession = {
          id: newId(),
          mode: timer.mode,
          startedAt: new Date(timer.sessionStartedAt).toISOString(),
          endedAt: new Date(Math.max(when, timer.sessionStartedAt)).toISOString(),
          durationMs: Math.round(duration),
          ...(timer.mode === 'countdown' && timer.targetMs ? { targetMs: timer.targetMs } : {})
        }
        const node = current.nodes[timer.nodeId]
        if (node) {
          nodes = {
            ...current.nodes,
            [node.id]: {
              ...node,
              sessions: [session, ...node.sessions],
              updatedAt: stamp
            }
          }
        }
      }
      commit({
        ...current,
        nodes,
        activeTimer: null,
        updatedAt: stamp
      })
      if (automatic) pushToast(t('sessionComplete'), 'success')
    },
    [commit, pushToast, t]
  )

  // Finalize countdowns globally, even when the timer panel is not mounted.
  useEffect(() => {
    const timer = data.activeTimer
    if (!timer || !timer.running || timer.mode !== 'countdown') return
    const signature = `${timer.nodeId}:${timer.sessionStartedAt}:${timer.targetMs ?? 0}`
    const check = (): void => {
      const current = dataRef.current.activeTimer
      if (!current || !current.running || current.mode !== 'countdown') return
      const elapsed =
        current.accumulatedMs +
        (current.startedAt ? Math.max(0, Date.now() - current.startedAt) : 0)
      if (
        current.targetMs &&
        elapsed >= current.targetMs &&
        finishingSignatureRef.current !== signature
      ) {
        finishingSignatureRef.current = signature
        finishTimer(Date.now(), true)
      }
    }
    check()
    const interval = window.setInterval(check, 500)
    return () => window.clearInterval(interval)
  }, [data.activeTimer, finishTimer])

  const navigate = useCallback((nodeId: string | null) => {
    setCurrentNodeId(nodeId)
    setView('workspace')
  }, [])

  const openInWorkspace = useCallback((nodeId: string | null) => {
    setCurrentNodeId(nodeId)
    setView('workspace')
  }, [])

  const createNode = useCallback(
    (parentId: string | null, title: string): string | null => {
      const current = dataRef.current
      if (parentId && (!current.nodes[parentId] || current.inboxIds.includes(parentId))) {
        return null
      }
      const id = newId()
      const stamp = nextTimestamp(current.updatedAt)
      const node: LeafNode = {
        id,
        title: title.trim() || t('untitled'),
        description: '',
        coverImage: null,
        completed: false,
        completedAt: null,
        createdAt: stamp,
        updatedAt: stamp,
        childIds: [],
        sessions: []
      }
      let nodes: Record<string, LeafNode> = { ...current.nodes, [id]: node }
      let rootIds = current.rootIds
      if (parentId) {
        const parent = current.nodes[parentId]
        const becomingParent = parent.childIds.length === 0
        nodes = {
          ...nodes,
          [parentId]: {
            ...parent,
            childIds: [...parent.childIds, id],
            ...(becomingParent ? { completed: false, completedAt: null } : {}),
            updatedAt: stamp
          }
        }
      } else {
        rootIds = [...rootIds, id]
      }
      commit({ ...current, nodes, rootIds, updatedAt: stamp })
      return id
    },
    [commit, t]
  )

  const addInboxItem = useCallback(
    (title: string): string | null => {
      const current = dataRef.current
      const trimmed = title.trim().slice(0, 500)
      if (!trimmed) return null
      const id = newId()
      const stamp = nextTimestamp(current.updatedAt)
      const node: LeafNode = {
        id,
        title: trimmed,
        description: '',
        coverImage: null,
        completed: false,
        completedAt: null,
        createdAt: stamp,
        updatedAt: stamp,
        childIds: [],
        sessions: []
      }
      commit({
        ...current,
        nodes: { ...current.nodes, [id]: node },
        inboxIds: [id, ...current.inboxIds],
        updatedAt: stamp
      })
      return id
    },
    [commit]
  )

  const updateNode = useCallback(
    (
      nodeId: string,
      patch: Partial<Pick<LeafNode, 'title' | 'description' | 'coverImage'>>
    ) => {
      commit((previous) => {
        const node = previous.nodes[nodeId]
        if (!node) return previous
        const stamp = nextTimestamp(previous.updatedAt)
        const title =
          patch.title !== undefined ? patch.title.trim() || t('untitled') : node.title
        const description =
          patch.description !== undefined ? sanitizeNote(patch.description) : node.description
        const coverImage =
          patch.coverImage !== undefined ? patch.coverImage : node.coverImage
        return {
          ...previous,
          nodes: {
            ...previous.nodes,
            [nodeId]: {
              ...node,
              title,
              description,
              coverImage,
              updatedAt: stamp
            }
          },
          updatedAt: stamp
        }
      })
    },
    [commit, t]
  )

  const deleteNode = useCallback(
    (nodeId: string) => {
      const current = dataRef.current
      if (!current.nodes[nodeId]) return
      const ids = new Set(subtreeIds(current, nodeId))
      const parentId = parentMap(current)[nodeId] ?? null
      const stamp = nextTimestamp(current.updatedAt)
      const nodes: Record<string, LeafNode> = { ...current.nodes }
      for (const id of ids) delete nodes[id]
      let rootIds = current.rootIds
      if (parentId) {
        const parent = current.nodes[parentId]
        nodes[parentId] = {
          ...parent,
          childIds: parent.childIds.filter((childId) => childId !== nodeId),
          updatedAt: stamp
        }
      } else {
        rootIds = rootIds.filter((id) => id !== nodeId)
      }
      const activeTimer =
        current.activeTimer && ids.has(current.activeTimer.nodeId)
          ? null
          : current.activeTimer
      commit({
        ...current,
        nodes,
        rootIds,
        inboxIds: current.inboxIds.filter((id) => !ids.has(id)),
        activeTimer,
        updatedAt: stamp
      })
      setCurrentNodeId((currentId) => (currentId && ids.has(currentId) ? parentId : currentId))
    },
    [commit]
  )

  const toggleComplete = useCallback(
    (nodeId: string) => {
      commit((previous) => {
        const node = previous.nodes[nodeId]
        if (!node || node.childIds.length > 0) return previous
        const stamp = nextTimestamp(previous.updatedAt)
        const completed = !node.completed
        return {
          ...previous,
          nodes: {
            ...previous.nodes,
            [nodeId]: {
              ...node,
              completed,
              completedAt: completed ? stamp : null,
              updatedAt: stamp
            }
          },
          updatedAt: stamp
        }
      })
    },
    [commit]
  )

  const moveNode = useCallback(
    (nodeId: string, parentId: string | null, index?: number): boolean => {
      const current = dataRef.current
      const moving = current.nodes[nodeId]
      if (!moving) return false
      // Inbox items leave the hierarchy through organizeInboxItem so they never
      // exist in both places at once.
      if (current.inboxIds.includes(nodeId)) return false
      if (parentId) {
        if (!current.nodes[parentId] || parentId === nodeId) return false
        if (isDescendant(current, nodeId, parentId)) return false
      }
      const oldParent = parentMap(current)[nodeId] ?? null
      const stamp = nextTimestamp(current.updatedAt)

      if (oldParent === parentId) {
        const source = parentId ? current.nodes[parentId].childIds : current.rootIds
        const filtered = source.filter((id) => id !== nodeId)
        const insertAt = clampIndex(index, filtered.length)
        const nextList = [...filtered.slice(0, insertAt), nodeId, ...filtered.slice(insertAt)]
        if (nextList.every((id, position) => id === source[position])) return true
        let nodes = current.nodes
        if (parentId) {
          const parent = current.nodes[parentId]
          nodes = {
            ...nodes,
            [parentId]: { ...parent, childIds: nextList, updatedAt: stamp }
          }
        }
        nodes = {
          ...nodes,
          [nodeId]: { ...moving, updatedAt: stamp }
        }
        commit({
          ...current,
          nodes,
          rootIds: parentId ? current.rootIds : nextList,
          updatedAt: stamp
        })
        return true
      }

      const nodes: Record<string, LeafNode> = { ...current.nodes }
      let rootIds = current.rootIds
      if (oldParent) {
        const parent = current.nodes[oldParent]
        nodes[oldParent] = {
          ...parent,
          childIds: parent.childIds.filter((id) => id !== nodeId),
          updatedAt: stamp
        }
      } else {
        rootIds = rootIds.filter((id) => id !== nodeId)
      }

      if (parentId) {
        const destination = nodes[parentId]
        const filtered = destination.childIds.filter((id) => id !== nodeId)
        const insertAt = clampIndex(index, filtered.length)
        const becomingParent = destination.childIds.length === 0
        nodes[parentId] = {
          ...destination,
          childIds: [...filtered.slice(0, insertAt), nodeId, ...filtered.slice(insertAt)],
          ...(becomingParent ? { completed: false, completedAt: null } : {}),
          updatedAt: stamp
        }
      } else {
        const insertAt = clampIndex(index, rootIds.length)
        rootIds = [...rootIds.slice(0, insertAt), nodeId, ...rootIds.slice(insertAt)]
      }
      nodes[nodeId] = { ...moving, updatedAt: stamp }
      commit({ ...current, nodes, rootIds, updatedAt: stamp })
      return true
    },
    [commit]
  )

  const organizeInboxItem = useCallback(
    (nodeId: string, parentId: string | null, index?: number): boolean => {
      const current = dataRef.current
      if (!current.inboxIds.includes(nodeId)) return false
      const moving = current.nodes[nodeId]
      if (!moving) return false
      if (parentId && (!current.nodes[parentId] || parentId === nodeId)) return false
      const stamp = nextTimestamp(current.updatedAt)
      const nodes: Record<string, LeafNode> = { ...current.nodes }
      let rootIds = current.rootIds

      if (parentId) {
        const destination = nodes[parentId]
        const filtered = destination.childIds.filter((id) => id !== nodeId)
        const insertAt = clampIndex(index, filtered.length)
        const becomingParent = destination.childIds.length === 0
        nodes[parentId] = {
          ...destination,
          childIds: [...filtered.slice(0, insertAt), nodeId, ...filtered.slice(insertAt)],
          ...(becomingParent ? { completed: false, completedAt: null } : {}),
          updatedAt: stamp
        }
      } else {
        const insertAt = clampIndex(index, rootIds.length)
        rootIds = [...rootIds.slice(0, insertAt), nodeId, ...rootIds.slice(insertAt)]
      }

      nodes[nodeId] = { ...moving, updatedAt: stamp }
      commit({
        ...current,
        nodes,
        rootIds,
        inboxIds: current.inboxIds.filter((id) => id !== nodeId),
        updatedAt: stamp
      })
      return true
    },
    [commit]
  )

  const startTimer = useCallback(
    (nodeId: string, mode: TimerMode, targetMs?: number): boolean => {
      const current = dataRef.current
      if (!current.nodes[nodeId]) return false
      const existing = current.activeTimer
      if (existing) {
        if (existing.nodeId !== nodeId || existing.mode !== mode) return false
        if (!existing.running) {
          if (
            existing.mode === 'countdown' &&
            existing.targetMs &&
            existing.accumulatedMs >= existing.targetMs
          ) {
            finishTimer(Date.now(), true)
            return false
          }
          const stamp = nextTimestamp(current.updatedAt)
          commit({
            ...current,
            activeTimer: {
              ...existing,
              running: true,
              startedAt: Date.now()
            },
            updatedAt: stamp
          })
        }
        return true
      }
      if (mode === 'countdown' && (!targetMs || targetMs <= 0)) return false
      const now = Date.now()
      const stamp = nextTimestamp(current.updatedAt)
      finishingSignatureRef.current = null
      commit({
        ...current,
        activeTimer: {
          nodeId,
          mode,
          running: true,
          startedAt: now,
          sessionStartedAt: now,
          accumulatedMs: 0,
          targetMs: mode === 'countdown' ? Math.round(targetMs as number) : null
        },
        updatedAt: stamp
      })
      return true
    },
    [commit, finishTimer]
  )

  const pauseTimer = useCallback(() => {
    const current = dataRef.current
    const timer = current.activeTimer
    if (!timer || !timer.running) return
    const now = Date.now()
    const elapsed =
      timer.accumulatedMs + (timer.startedAt ? Math.max(0, now - timer.startedAt) : 0)
    if (timer.mode === 'countdown' && timer.targetMs && elapsed >= timer.targetMs) {
      finishTimer(now, true)
      return
    }
    const stamp = nextTimestamp(current.updatedAt)
    commit({
      ...current,
      activeTimer: {
        ...timer,
        running: false,
        startedAt: null,
        accumulatedMs: elapsed
      },
      updatedAt: stamp
    })
  }, [commit, finishTimer])

  const resumeTimer = useCallback(() => {
    const current = dataRef.current
    const timer = current.activeTimer
    if (!timer || timer.running) return
    if (timer.mode === 'countdown' && timer.targetMs && timer.accumulatedMs >= timer.targetMs) {
      finishTimer(Date.now(), true)
      return
    }
    const stamp = nextTimestamp(current.updatedAt)
    commit({
      ...current,
      activeTimer: { ...timer, running: true, startedAt: Date.now() },
      updatedAt: stamp
    })
  }, [commit, finishTimer])

  const stopTimer = useCallback(() => {
    finishTimer(Date.now(), false)
  }, [finishTimer])

  const deleteSession = useCallback(
    (nodeId: string, sessionId: string) => {
      commit((previous) => {
        const node = previous.nodes[nodeId]
        if (!node) return previous
        const stamp = nextTimestamp(previous.updatedAt)
        return {
          ...previous,
          nodes: {
            ...previous.nodes,
            [nodeId]: {
              ...node,
              sessions: node.sessions.filter((session) => session.id !== sessionId),
              updatedAt: stamp
            }
          },
          updatedAt: stamp
        }
      })
    },
    [commit]
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      commit((previous) => ({
        ...previous,
        settings: normalizeSettings({ ...previous.settings, ...patch }),
        updatedAt: nextTimestamp(previous.updatedAt)
      }))
    },
    [commit]
  )

  const retrySave = useCallback(() => {
    const requestId = ++saveRequestRef.current
    setSaveStatus('saving')
    setSaveError(null)
    void window.leaf
      .save(dataRef.current)
      .then((result) => {
        if (requestId !== saveRequestRef.current) return
        if (result.ok) setSaveStatus('saved')
        else {
          setSaveStatus('error')
          setSaveError(result.error ?? t('genericError'))
        }
      })
      .catch((error: unknown) => {
        if (requestId !== saveRequestRef.current) return
        setSaveStatus('error')
        setSaveError(error instanceof Error ? error.message : t('genericError'))
      })
  }, [t])

  const exportBackup = useCallback(async () => {
    try {
      const result = await window.leaf.exportData(dataRef.current)
      if (result.canceled) return
      if (result.error) {
        pushToast(t('exportError', { error: result.error }), 'error')
      } else {
        pushToast(t('exportSuccess'), 'success')
      }
    } catch (error) {
      pushToast(
        t('exportError', {
          error: error instanceof Error ? error.message : t('genericError')
        }),
        'error'
      )
    }
  }, [pushToast, t])

  const startImport = useCallback(async () => {
    try {
      const result = await window.leaf.importData()
      if (result.canceled) return
      if ('error' in result) {
        pushToast(t('importError', { error: result.error }), 'error')
        return
      }
      setImportPending(result.pending)
    } catch (error) {
      pushToast(
        t('importError', {
          error: error instanceof Error ? error.message : t('genericError')
        }),
        'error'
      )
    }
  }, [pushToast, t])

  const cancelImport = useCallback(() => {
    if (importPending) void window.leaf.cancelImport(importPending.token)
    setImportPending(null)
  }, [importPending])

  const confirmImport = useCallback(async () => {
    if (!importPending) return
    try {
      const result = await window.leaf.commitImport(importPending.token)
      if (!result.ok || !result.data) {
        pushToast(
          t('importError', { error: result.error ?? t('genericError') }),
          'error'
        )
        return
      }
      skipSaveRef.current = true
      applyData(result.data)
      setCurrentNodeId(null)
      setView('workspace')
      setWarnings([])
      setImportPending(null)
      setSaveStatus('saved')
      setSaveError(null)
      pushToast(t('importSuccess'), 'success')
    } catch (error) {
      pushToast(
        t('importError', {
          error: error instanceof Error ? error.message : t('genericError')
        }),
        'error'
      )
    }
  }, [applyData, importPending, pushToast, t])

  const dismissWarnings = useCallback(() => setWarnings([]), [])
  const reload = useCallback(() => window.location.reload(), [])

  const value: AppContextValue = {
    data,
    progress,
    timeTotals,
    lang,
    dir,
    t,
    loading,
    loadError,
    warnings,
    dismissWarnings,
    reload,
    saveStatus,
    saveError,
    retrySave,
    dataPath,
    toasts,
    pushToast,
    dismissToast,
    view,
    setView,
    currentNodeId,
    navigate,
    openInWorkspace,
    createNode,
    updateNode,
    deleteNode,
    toggleComplete,
    moveNode,
    addInboxItem,
    organizeInboxItem,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    deleteSession,
    updateSettings,
    exportBackup,
    importPending,
    startImport,
    confirmImport,
    cancelImport
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider.')
  return context
}
