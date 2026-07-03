import { create } from 'zustand'
import { loadPersisted, savePersisted } from '@/lib/persist'

export interface Bookmark {
  readonly url: string
  readonly title: string
  readonly faviconUrl: string | null
  readonly addedAt: number
}

interface BookmarkState {
  items: readonly Bookmark[]
  isBookmarked(url: string): boolean
  toggle(url: string, title: string, faviconUrl: string | null): void
  remove(url: string): void
}

/** Persisted bookmark collection. Time Capsule snapshots arrive in M2. */
export const useBookmarkStore = create<BookmarkState>((set, get) => ({
  items: loadPersisted<readonly Bookmark[]>('bookmarks', []),

  isBookmarked: (url) => get().items.some((item) => item.url === url),

  toggle: (url, title, faviconUrl) => {
    const items = get().isBookmarked(url)
      ? get().items.filter((item) => item.url !== url)
      : [{ url, title, faviconUrl, addedAt: Date.now() }, ...get().items]
    set({ items })
    savePersisted('bookmarks', items)
  },

  remove: (url) => {
    const items = get().items.filter((item) => item.url !== url)
    set({ items })
    savePersisted('bookmarks', items)
  }
}))
