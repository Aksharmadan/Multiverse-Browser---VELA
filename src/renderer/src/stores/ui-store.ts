import { create } from 'zustand'
import type { MultiverseModeId, OrbState, ThemeId } from '@shared/models'
import { loadPersisted, savePersisted } from '@/lib/persist'
import { useSettingsStore } from './settings-store'

export type LaunchPhase = 'void' | 'assembling' | 'ignite' | 'materialize' | 'workspace'
export type PanelId = 'ai' | 'bookmarks' | 'downloads' | 'history' | 'notes' | 'settings'
export type ModeTransition = 'idle' | 'out' | 'in'

const MODE_OUT_MS = 380
const MODE_TOTAL_MS = 760

interface UiState {
  launchPhase: LaunchPhase
  consoleOpen: boolean
  sidebarExpanded: boolean
  reducedMotion: boolean
  theme: ThemeId
  orbState: OrbState
  activePanel: PanelId | null
  mode: MultiverseModeId
  multiverseOpen: boolean
  modeTransition: ModeTransition
  toast: string | null
  findOpen: boolean
  /** Tab card under the cursor; holding Space peeks it full-size. */
  hoveredTabId: string | null
  peekOpen: boolean
  setLaunchPhase(phase: LaunchPhase): void
  skipLaunch(): void
  setConsoleOpen(open: boolean): void
  setSidebarExpanded(expanded: boolean): void
  setReducedMotion(reduced: boolean): void
  setOrbState(state: OrbState): void
  togglePanel(panel: PanelId): void
  closePanel(): void
  setMultiverseOpen(open: boolean): void
  /** Dissolve → void → materialize into the chosen reality (spec: Multiverse). */
  switchMode(mode: MultiverseModeId): void
  showToast(message: string): void
  setFindOpen(open: boolean): void
  setHoveredTab(tabId: string | null): void
  setPeekOpen(open: boolean): void
}

export const useUiStore = create<UiState>((set, get) => ({
  launchPhase: 'void',
  consoleOpen: false,
  sidebarExpanded: false,
  reducedMotion: false,
  theme: 'deep-space',
  orbState: 'idle',
  activePanel: null,
  mode: loadPersisted<MultiverseModeId>('mode', 'aether'),
  multiverseOpen: false,
  modeTransition: 'idle',
  toast: null,
  findOpen: false,
  hoveredTabId: null,
  peekOpen: false,
  setLaunchPhase: (launchPhase) => set({ launchPhase }),
  skipLaunch: () => set({ launchPhase: 'workspace' }),
  setConsoleOpen: (consoleOpen) => set({ consoleOpen }),
  setSidebarExpanded: (sidebarExpanded) => set({ sidebarExpanded }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setOrbState: (orbState) => set({ orbState }),
  togglePanel: (panel) =>
    set((state) => ({ activePanel: state.activePanel === panel ? null : panel })),
  closePanel: () => set({ activePanel: null }),
  setMultiverseOpen: (multiverseOpen) => set({ multiverseOpen }),
  switchMode: (mode) => {
    const state = get()
    if (state.modeTransition !== 'idle') return
    if (state.mode === mode) {
      set({ multiverseOpen: false })
      return
    }
    savePersisted('mode', mode)
    if (state.reducedMotion) {
      set({ mode, multiverseOpen: false })
      return
    }
    set({ modeTransition: 'out', multiverseOpen: false })
    window.setTimeout(() => set({ mode, modeTransition: 'in' }), MODE_OUT_MS)
    window.setTimeout(() => set({ modeTransition: 'idle' }), MODE_TOTAL_MS)
  },
  setFindOpen: (findOpen) => set({ findOpen }),
  setHoveredTab: (hoveredTabId) =>
    set((state) => ({
      hoveredTabId,
      peekOpen: hoveredTabId === null ? false : state.peekOpen
    })),
  setPeekOpen: (peekOpen) => set({ peekOpen }),
  showToast: (message) => {
    set({ toast: message })
    window.setTimeout(() => {
      if (get().toast === message) set({ toast: null })
    }, 4000)
  }
}))

/**
 * Wire reduced motion into the store (doc 11): OS preference ∪ the user's
 * own "always calm" setting — either one turns the springs off.
 */
export function installReducedMotionSync(): void {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  const apply = (): void => {
    const calm = useSettingsStore.getState().motionPref === 'calm'
    const reduced = query.matches || calm
    useUiStore.getState().setReducedMotion(reduced)
    document.documentElement.classList.toggle('vela-native-cursor', reduced)
  }
  apply()
  query.addEventListener('change', apply)
  useSettingsStore.subscribe(apply)
}
