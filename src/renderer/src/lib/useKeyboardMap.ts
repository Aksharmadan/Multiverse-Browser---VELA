import { useEffect, type RefObject } from 'react'
import type { ShortcutId } from '@shared/ipc'
import { useTabStore, selectActiveTab } from '@/stores/tab-store'
import { useBookmarkStore } from '@/stores/bookmark-store'
import { useUiStore } from '@/stores/ui-store'
import { useWorkspaceStore } from '@/stores/workspace-store'

/**
 * One shortcut vocabulary, two entry points (doc 11): DOM keydown when the
 * UI window has focus, and main-process forwarding (before-input-event) when
 * a page does — clicking into a website must never kill VELA's shortcuts.
 */
export function executeShortcut(
  shortcut: ShortcutId,
  searchInput: RefObject<HTMLInputElement | null>
): void {
  const ui = useUiStore.getState()
  const tabs = useTabStore.getState()

  switch (shortcut) {
    case 'multiverse':
      ui.setMultiverseOpen(!ui.multiverseOpen)
      return
    case 'console':
      ui.setConsoleOpen(!ui.consoleOpen)
      return
    case 'focus-search':
    case 'new-tab':
      ui.setConsoleOpen(false)
      // The search bar lives inside a world — descend into the active one.
      useWorkspaceStore.getState().ensureNested()
      if (shortcut === 'new-tab') void tabs.goHome()
      // Focus after the home surface mounts (RealityLayer transition).
      window.setTimeout(() => searchInput.current?.focus(), 120)
      return
    case 'bookmark': {
      const active = selectActiveTab(tabs)
      if (active) {
        useBookmarkStore.getState().toggle(active.url, active.title, active.faviconUrl)
      }
      return
    }
    case 'close-tab':
      void tabs.closeActiveTab()
      return
    case 'next-tab':
      void tabs.cycleTab(1)
      return
    case 'prev-tab':
      void tabs.cycleTab(-1)
      return
    case 'find': {
      if (selectActiveTab(tabs)) ui.setFindOpen(true)
      return
    }
    case 'zoom-in':
    case 'zoom-out':
    case 'zoom-reset': {
      const active = selectActiveTab(tabs)
      if (active) {
        const action = shortcut === 'zoom-in' ? 'in' : shortcut === 'zoom-out' ? 'out' : 'reset'
        void window.vela.tabs.setZoom(active.id, action)
      }
      return
    }
    case 'reopen-tab':
      void tabs.reopenClosedTab()
      return
    default: {
      if (shortcut.startsWith('jump-')) {
        void tabs.jumpToTab(Number(shortcut.slice(5)) - 1)
      }
    }
  }
}

function fromKeyEvent(event: KeyboardEvent): ShortcutId | null {
  const cmd = event.metaKey || event.ctrlKey
  const key = event.key.toLowerCase()
  if (cmd && event.shiftKey && key === 'm') return 'multiverse'
  if (cmd && event.shiftKey && key === 't') return 'reopen-tab'
  if (event.ctrlKey && event.key === 'Tab') return event.shiftKey ? 'prev-tab' : 'next-tab'
  if (!cmd || event.altKey) return null
  if (key === 'k') return 'console'
  if (key === 'l') return 'focus-search'
  if (key === 't') return 'new-tab'
  if (key === 'w') return 'close-tab'
  if (key === 'd') return 'bookmark'
  if (key === 'f') return 'find'
  if (key === '=' || key === '+') return 'zoom-in'
  if (key === '-') return 'zoom-out'
  if (key === '0') return 'zoom-reset'
  if (/^[1-9]$/.test(key)) return `jump-${key}` as ShortcutId
  return null
}

export function useKeyboardMap(searchInput: RefObject<HTMLInputElement | null>): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        const ui = useUiStore.getState()
        const workspaces = useWorkspaceStore.getState()
        if (ui.findOpen) ui.setFindOpen(false)
        else if (ui.consoleOpen) ui.setConsoleOpen(false)
        else if (ui.multiverseOpen) ui.setMultiverseOpen(false)
        else if (ui.activePanel !== null) ui.closePanel()
        else if (workspaces.level === 'nested') {
          // Last resort for Esc: pull back up to the overview of any reality.
          void useTabStore.getState().goHome()
          workspaces.ascend()
        }
        return
      }
      const shortcut = fromKeyEvent(event)
      if (shortcut !== null) {
        event.preventDefault()
        executeShortcut(shortcut, searchInput)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    const offForwarded = window.vela.shortcuts.onTriggered((shortcut) =>
      executeShortcut(shortcut, searchInput)
    )
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      offForwarded()
    }
  }, [searchInput])
}
