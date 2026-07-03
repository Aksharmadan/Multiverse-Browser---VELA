import { create } from 'zustand'
import { loadPersisted, savePersisted } from '@/lib/persist'

export type SearchEngineId = 'duckduckgo' | 'google' | 'brave' | 'bing'
export type MotionPref = 'system' | 'calm'

export const searchEngines: Record<SearchEngineId, { name: string; url: string }> = {
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  brave: { name: 'Brave', url: 'https://search.brave.com/search?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' }
}

interface SettingsState {
  searchEngine: SearchEngineId
  /** 'calm' forces reduced motion regardless of the OS setting. */
  motionPref: MotionPref
  setSearchEngine(engine: SearchEngineId): void
  setMotionPref(pref: MotionPref): void
}

export const useSettingsStore = create<SettingsState>((set) => ({
  searchEngine: loadPersisted<SearchEngineId>('search-engine', 'duckduckgo'),
  motionPref: loadPersisted<MotionPref>('motion-pref', 'system'),
  setSearchEngine: (searchEngine) => {
    set({ searchEngine })
    savePersisted('search-engine', searchEngine)
  },
  setMotionPref: (motionPref) => {
    set({ motionPref })
    savePersisted('motion-pref', motionPref)
  }
}))

export function currentSearchUrl(): string {
  return searchEngines[useSettingsStore.getState().searchEngine].url
}
