import { create } from 'zustand'
import { loadPersisted, savePersisted } from '@/lib/persist'

export interface HistoryEntry {
  readonly url: string
  readonly title: string
  readonly visitedAt: number
}

const HISTORY_CAP = 500

interface HistoryState {
  entries: readonly HistoryEntry[]
  record(url: string, title: string): void
  clear(): void
}

/**
 * Renderer-side visit log fed by tab snapshots (see tab-store). Persisted to
 * localStorage until the SQLite adapter lands in M2 (doc 06).
 */
export const useHistoryStore = create<HistoryState>((set, get) => ({
  entries: loadPersisted<readonly HistoryEntry[]>('history', []),

  record: (url, title) => {
    if (url === 'about:blank') return
    const last = get().entries[0]
    if (last && last.url === url) return
    const entries = [{ url, title, visitedAt: Date.now() }, ...get().entries].slice(0, HISTORY_CAP)
    set({ entries })
    savePersisted('history', entries)
  },

  clear: () => {
    set({ entries: [] })
    savePersisted('history', [])
  }
}))
