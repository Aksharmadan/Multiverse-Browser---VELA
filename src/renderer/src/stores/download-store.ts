import { create } from 'zustand'
import type { DownloadSnapshot } from '@shared/models'

interface DownloadStoreState {
  downloads: readonly DownloadSnapshot[]
  applySnapshot(downloads: readonly DownloadSnapshot[]): void
}

/** Pure mirror of the main-process DownloadManager (doc 06 mirror pattern). */
export const useDownloadStore = create<DownloadStoreState>((set) => ({
  downloads: [],
  applySnapshot: (downloads) => set({ downloads })
}))

export const selectActiveDownloadCount = (state: DownloadStoreState): number =>
  state.downloads.filter((download) => download.state === 'progressing').length

export function installDownloadSync(): () => void {
  const store = useDownloadStore.getState()
  const off = window.vela.downloads.onUpdated((downloads) => store.applySnapshot(downloads))
  void window.vela.downloads.list().then((downloads) => store.applySnapshot(downloads))
  return off
}
