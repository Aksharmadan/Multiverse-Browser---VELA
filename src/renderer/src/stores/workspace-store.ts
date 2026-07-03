import { create } from 'zustand'
import { loadPersisted, savePersisted } from '@/lib/persist'

/**
 * The workspace model behind every reality's nested layer (spec: nested
 * realities). A workspace is one project-world: Aether renders it as a
 * planet, Terminal as a session. Tabs are assigned to exactly one workspace;
 * the assignment lives here in the renderer — main knows nothing about
 * worlds, only tabs.
 */

export type RealityLevel = 'overview' | 'nested'

export interface Workspace {
  readonly id: string
  readonly name: string
  /** Accent color driving planet atmosphere / session tint. */
  readonly color: string
  readonly createdAt: number
  readonly lastActiveAt: number
}

const WORKSPACE_COLORS = ['#a5d8ff', '#a78bfa', '#34d399', '#fda4af', '#fbbf24', '#3b82f6']

interface PersistedShape {
  readonly workspaces: readonly Workspace[]
  readonly assignments: Readonly<Record<string, string>>
  readonly activeWorkspaceId: string
}

interface WorkspaceState {
  workspaces: readonly Workspace[]
  /** tabId → workspaceId */
  assignments: Readonly<Record<string, string>>
  activeWorkspaceId: string
  level: RealityLevel
  createWorkspace(name?: string): Workspace
  renameWorkspace(id: string, name: string): void
  /** Deleting is only allowed for empty worlds — tabs are never orphaned. */
  deleteWorkspace(id: string): boolean
  enterWorkspace(id: string): void
  ascend(): void
  /** Stay in the active world but make sure we're inside it, not in orbit. */
  ensureNested(): void
  assignTab(tabId: string, workspaceId?: string): void
  /** Drop assignments for dead tabs; adopt unknown tabs into the active world. */
  reconcileTabs(aliveTabIds: readonly string[]): void
  workspaceOf(tabId: string): string
  tabCountOf(workspaceId: string, aliveTabIds: readonly string[]): number
}

function makeWorkspace(name: string, index: number): Workspace {
  return {
    id: crypto.randomUUID(),
    name,
    color: WORKSPACE_COLORS[index % WORKSPACE_COLORS.length] ?? '#a5d8ff',
    createdAt: Date.now(),
    lastActiveAt: Date.now()
  }
}

function loadInitial(): PersistedShape {
  const fallbackPrime = makeWorkspace('Prime', 0)
  const persisted = loadPersisted<PersistedShape | null>('workspaces', null)
  if (persisted && persisted.workspaces.length > 0) {
    const active = persisted.workspaces.some((ws) => ws.id === persisted.activeWorkspaceId)
      ? persisted.activeWorkspaceId
      : (persisted.workspaces[0]?.id ?? fallbackPrime.id)
    return { ...persisted, activeWorkspaceId: active }
  }
  return { workspaces: [fallbackPrime], assignments: {}, activeWorkspaceId: fallbackPrime.id }
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => {
  const persist = (): void => {
    const { workspaces, assignments, activeWorkspaceId } = get()
    savePersisted('workspaces', { workspaces, assignments, activeWorkspaceId })
  }
  const initial = loadInitial()

  return {
    workspaces: initial.workspaces,
    assignments: initial.assignments,
    activeWorkspaceId: initial.activeWorkspaceId,
    level: 'overview',

    createWorkspace: (name) => {
      const { workspaces } = get()
      const workspace = makeWorkspace(name ?? `World ${workspaces.length + 1}`, workspaces.length)
      set({ workspaces: [...workspaces, workspace] })
      persist()
      return workspace
    },

    renameWorkspace: (id, name) => {
      const trimmed = name.trim()
      if (trimmed.length === 0) return
      set((state) => ({
        workspaces: state.workspaces.map((ws) => (ws.id === id ? { ...ws, name: trimmed } : ws))
      }))
      persist()
    },

    deleteWorkspace: (id) => {
      const state = get()
      if (state.workspaces.length <= 1) return false
      if (Object.values(state.assignments).includes(id)) return false
      const workspaces = state.workspaces.filter((ws) => ws.id !== id)
      set({
        workspaces,
        activeWorkspaceId:
          state.activeWorkspaceId === id
            ? (workspaces[0]?.id ?? state.activeWorkspaceId)
            : state.activeWorkspaceId
      })
      persist()
      return true
    },

    enterWorkspace: (id) => {
      if (!get().workspaces.some((ws) => ws.id === id)) return
      set((state) => ({
        activeWorkspaceId: id,
        level: 'nested',
        workspaces: state.workspaces.map((ws) =>
          ws.id === id ? { ...ws, lastActiveAt: Date.now() } : ws
        )
      }))
      persist()
    },

    ascend: () => set({ level: 'overview' }),

    ensureNested: () => {
      if (get().level !== 'nested') set({ level: 'nested' })
    },

    assignTab: (tabId, workspaceId) => {
      const target = workspaceId ?? get().activeWorkspaceId
      set((state) => ({ assignments: { ...state.assignments, [tabId]: target } }))
      persist()
    },

    reconcileTabs: (aliveTabIds) => {
      const { assignments, activeWorkspaceId } = get()
      const next: Record<string, string> = {}
      let changed = false
      for (const tabId of aliveTabIds) {
        const existing = assignments[tabId]
        next[tabId] = existing ?? activeWorkspaceId
        if (existing === undefined) changed = true
      }
      if (Object.keys(assignments).length !== aliveTabIds.length) changed = true
      if (changed) {
        set({ assignments: next })
        persist()
      }
    },

    workspaceOf: (tabId) => get().assignments[tabId] ?? get().activeWorkspaceId,

    tabCountOf: (workspaceId, aliveTabIds) => {
      const { assignments } = get()
      return aliveTabIds.filter((tabId) => assignments[tabId] === workspaceId).length
    }
  }
})

/** 0–1 glow figure for a planet: fed by tab count and recency of use. */
export function activityOf(workspace: Workspace, tabCount: number): number {
  const ageHours = (Date.now() - workspace.lastActiveAt) / 3_600_000
  const recency = Math.max(0, 1 - ageHours / 72)
  const load = Math.min(1, tabCount / 8)
  return 0.25 + recency * 0.45 + load * 0.3
}
