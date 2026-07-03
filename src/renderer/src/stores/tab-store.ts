import { create } from 'zustand'
import type { TabSnapshot } from '@shared/models'
import { classify } from '@/lib/intent'
import { useHistoryStore } from './history-store'
import { useWorkspaceStore } from './workspace-store'

/**
 * Renderer mirror of main-process tab truth (doc 06). `applySnapshot` is the
 * only writer for mirrored fields; actions are thin IPC calls whose effects
 * arrive back as push events.
 */
interface ClosedTab {
  readonly url: string
  readonly title: string
}

const CLOSED_STACK_CAP = 20

interface TabStoreState {
  tabs: readonly TabSnapshot[]
  previews: Readonly<Record<string, string>>
  recentlyClosed: readonly ClosedTab[]
  applySnapshot(tabs: readonly TabSnapshot[]): void
  applyPreview(tabId: string, dataUrl: string): void
  submitInput(input: string): Promise<void>
  openTab(url: string): Promise<void>
  activateTab(tabId: string): Promise<void>
  closeTab(tabId: string): Promise<void>
  closeActiveTab(): Promise<void>
  cycleTab(direction: 1 | -1): Promise<void>
  /** Return to the home surface without closing anything. */
  goHome(): Promise<void>
  /** ⌘⇧T — bring back the most recently closed tab. */
  reopenClosedTab(): Promise<void>
  /** ⌘1–9 — jump to the nth tab of the current world. */
  jumpToTab(index: number): Promise<void>
}

export const useTabStore = create<TabStoreState>((set, get) => ({
  tabs: [],
  previews: {},
  recentlyClosed: [],

  applySnapshot: (tabs) =>
    set((state) => {
      // Feed the visit log: a tab whose URL changed since the last snapshot
      // has navigated (doc 06 — cross-store writes go through getState()).
      const previous = new Map(state.tabs.map((tab) => [tab.id, tab.url]))
      for (const tab of tabs) {
        if (!tab.isLoading && previous.get(tab.id) !== tab.url) {
          useHistoryStore.getState().record(tab.url, tab.title)
        }
      }
      const alive = new Set(tabs.map((tab) => tab.id))
      // Tabs that vanished were closed — remember them for ⌘⇧T.
      const closed = state.tabs
        .filter((tab) => !alive.has(tab.id) && tab.url !== 'about:blank')
        .map((tab) => ({ url: tab.url, title: tab.title }))
      const recentlyClosed =
        closed.length > 0
          ? [...closed, ...state.recentlyClosed].slice(0, CLOSED_STACK_CAP)
          : state.recentlyClosed
      // Adopt unknown tabs (e.g. popups opened by pages) into the active
      // world and drop assignments for closed ones.
      useWorkspaceStore.getState().reconcileTabs([...alive])
      const previews = Object.fromEntries(
        Object.entries(state.previews).filter(([id]) => alive.has(id))
      )
      return { tabs, previews, recentlyClosed }
    }),

  applyPreview: (tabId, dataUrl) =>
    set((state) => ({ previews: { ...state.previews, [tabId]: dataUrl } })),

  submitInput: async (input) => {
    const intent = classify(input)
    if (intent.kind === 'rejected') return
    await get().openTab(intent.url)
  },

  openTab: async (url) => {
    const workspaces = useWorkspaceStore.getState()
    const tabId = await window.vela.tabs.create({ url, activate: true })
    workspaces.assignTab(tabId)
    workspaces.ensureNested()
  },

  activateTab: async (tabId) => {
    // Landing on a tab lands on its world — cross-world activation flies there.
    const workspaces = useWorkspaceStore.getState()
    const home = workspaces.assignments[tabId]
    if (home !== undefined) workspaces.enterWorkspace(home)
    await window.vela.tabs.activate(tabId)
  },

  closeTab: async (tabId) => {
    await window.vela.tabs.close(tabId)
  },

  closeActiveTab: async () => {
    const active = get().tabs.find((tab) => tab.isActive)
    if (active) await get().closeTab(active.id)
  },

  goHome: async () => {
    await window.vela.tabs.deactivate()
  },

  reopenClosedTab: async () => {
    const [latest, ...rest] = get().recentlyClosed
    if (!latest) return
    set({ recentlyClosed: rest })
    await get().openTab(latest.url)
  },

  jumpToTab: async (index) => {
    const workspaces = useWorkspaceStore.getState()
    const tabs = get().tabs.filter(
      (tab) => workspaces.assignments[tab.id] === workspaces.activeWorkspaceId
    )
    const target = tabs[index]
    if (target) await get().activateTab(target.id)
  },

  cycleTab: async (direction) => {
    // Cycling stays inside the current world (doc: nested realities).
    const workspaces = useWorkspaceStore.getState()
    const tabs = get().tabs.filter(
      (tab) => workspaces.assignments[tab.id] === workspaces.activeWorkspaceId
    )
    if (tabs.length < 2) return
    const index = tabs.findIndex((tab) => tab.isActive)
    const next = tabs[(index + direction + tabs.length) % tabs.length]
    if (next) await get().activateTab(next.id)
  }
}))

export const selectActiveTab = (state: { tabs: readonly TabSnapshot[] }): TabSnapshot | undefined =>
  state.tabs.find((tab) => tab.isActive)

/** Subscribe the mirror to main-process push events. Returns a cleanup. */
export function installTabSync(): () => void {
  const store = useTabStore.getState()
  const offUpdated = window.vela.tabs.onUpdated((tabs) => store.applySnapshot(tabs))
  const offPreview = window.vela.tabs.onPreview((preview) =>
    store.applyPreview(preview.tabId, preview.dataUrl)
  )
  void window.vela.tabs.list().then((tabs) => {
    store.applySnapshot(tabs)
    // Boot continuity: if main still holds an active page (dev reload, crash
    // recovery), land inside its world — never strand a live view floating
    // over the galaxy overview.
    const active = tabs.find((tab) => tab.isActive)
    if (active) {
      const workspaces = useWorkspaceStore.getState()
      workspaces.enterWorkspace(workspaces.assignments[active.id] ?? workspaces.activeWorkspaceId)
    }
  })
  return () => {
    offUpdated()
    offPreview()
  }
}
