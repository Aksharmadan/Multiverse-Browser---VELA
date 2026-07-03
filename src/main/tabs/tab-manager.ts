import { WebContentsView, type BrowserWindow, type Input } from 'electron'
import { randomUUID } from 'node:crypto'
import type { ContentBounds, TabSnapshot } from '@shared/models'
import { IpcEvents, type ShortcutId } from '@shared/ipc'
import { checkNavigation, TAB_PARTITION } from '../security/policy'

const PREVIEW_WIDTH = 480
const PREVIEW_JPEG_QUALITY = 70

/**
 * VELA's chords, matched inside page WebContents. When focus is in a page the
 * UI window never receives keystrokes — these are intercepted here and
 * replayed to the renderer. Everything else passes through untouched; Esc is
 * deliberately never stolen (pages need it for fullscreen video and modals).
 */
function matchShortcut(input: Input): ShortcutId | null {
  // Chorded keys arrive as rawKeyDown; docs claim keyDown/keyUp only.
  if (input.type !== 'keyDown' && input.type !== 'rawKeyDown') return null
  const key = input.key.toLowerCase()
  if (input.meta && input.shift && key === 'm') return 'multiverse'
  if (input.meta && input.shift && key === 't') return 'reopen-tab'
  if (input.control && key === 'tab') return input.shift ? 'prev-tab' : 'next-tab'
  if (input.meta && !input.shift && !input.alt && !input.control) {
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
  }
  // ⌘⇧= is how ⌘+ arrives on many layouts.
  if (input.meta && input.shift && (key === '=' || key === '+')) return 'zoom-in'
  return null
}

interface TabRecord {
  readonly id: string
  view: WebContentsView | null
  url: string
  title: string
  faviconUrl: string | null
  isLoading: boolean
  previewVersion: number
  readonly createdAt: number
}

/**
 * Owns every tab's WebContentsView (doc 07). The renderer holds only a mirror;
 * this class is the source of truth for tab lifecycle, and pushes full snapshot
 * arrays on every change so the mirror stays trivially consistent.
 */
export class TabManager {
  private readonly tabs = new Map<string, TabRecord>()
  private activeTabId: string | null = null
  private contentBounds: ContentBounds = { x: 0, y: 0, width: 0, height: 0 }

  constructor(private readonly window: BrowserWindow) {}

  create(url: string, activate: boolean): string {
    const id = randomUUID()
    const record: TabRecord = {
      id,
      view: null,
      url,
      title: url,
      faviconUrl: null,
      isLoading: true,
      previewVersion: 0,
      createdAt: Date.now()
    }
    this.tabs.set(id, record)
    this.attachView(record)
    if (activate) this.activate(id)
    this.publish()
    return id
  }

  activate(tabId: string): void {
    const record = this.tabs.get(tabId)
    if (!record) return

    const previous = this.activeTabId !== null ? this.tabs.get(this.activeTabId) : undefined
    if (previous?.view && previous.id !== tabId) {
      void this.capturePreview(previous)
      this.window.contentView.removeChildView(previous.view)
    }

    this.activeTabId = tabId
    if (record.view) {
      this.window.contentView.addChildView(record.view)
      this.applyBounds(record.view)
      record.view.webContents.focus()
    }
    this.publish()
  }

  close(tabId: string): void {
    const record = this.tabs.get(tabId)
    if (!record) return
    if (record.view) {
      if (this.activeTabId === tabId) {
        this.window.contentView.removeChildView(record.view)
      }
      record.view.webContents.close()
      record.view = null
    }
    this.tabs.delete(tabId)
    if (this.activeTabId === tabId) {
      this.activeTabId = null
      const next = [...this.tabs.keys()].at(-1)
      if (next !== undefined) this.activate(next)
    }
    this.publish()
  }

  navigate(tabId: string, url: string): void {
    const record = this.tabs.get(tabId)
    if (!record?.view || !checkNavigation(url)) return
    void record.view.webContents.loadURL(url)
  }

  goBack(tabId: string): void {
    this.tabs.get(tabId)?.view?.webContents.navigationHistory.goBack()
  }

  goForward(tabId: string): void {
    this.tabs.get(tabId)?.view?.webContents.navigationHistory.goForward()
  }

  reload(tabId: string): void {
    this.tabs.get(tabId)?.view?.webContents.reload()
  }

  find(tabId: string, text: string, forward: boolean, findNext: boolean): void {
    const wc = this.tabs.get(tabId)?.view?.webContents
    if (!wc || text.length === 0) return
    wc.findInPage(text, { forward, findNext })
  }

  stopFind(tabId: string): void {
    this.tabs.get(tabId)?.view?.webContents.stopFindInPage('clearSelection')
  }

  setZoom(tabId: string, action: 'in' | 'out' | 'reset'): void {
    const wc = this.tabs.get(tabId)?.view?.webContents
    if (!wc) return
    if (action === 'reset') {
      wc.setZoomLevel(0)
      return
    }
    const next = wc.getZoomLevel() + (action === 'in' ? 0.5 : -0.5)
    wc.setZoomLevel(Math.max(-4, Math.min(6, next)))
  }

  /** Return to the home surface: detach the active view without closing it. */
  deactivate(): void {
    const active = this.activeTabId !== null ? this.tabs.get(this.activeTabId) : undefined
    if (active?.view) {
      void this.capturePreview(active)
      this.window.contentView.removeChildView(active.view)
    }
    this.activeTabId = null
    this.publish()
  }

  setContentBounds(bounds: ContentBounds): void {
    this.contentBounds = {
      x: Math.max(0, Math.round(bounds.x)),
      y: Math.max(0, Math.round(bounds.y)),
      width: Math.max(0, Math.round(bounds.width)),
      height: Math.max(0, Math.round(bounds.height))
    }
    const active = this.activeTabId !== null ? this.tabs.get(this.activeTabId) : undefined
    if (active?.view) this.applyBounds(active.view)
  }

  /**
   * Test harness (gated behind VELA_DEBUG_INPUT): synthesize a keystroke in
   * the active tab through the real browser input pipeline, so tests can
   * exercise before-input-event forwarding — CDP-injected keys bypass it.
   */
  debugDispatchKey(key: string, modifiers: readonly string[]): void {
    const active = this.activeTabId !== null ? this.tabs.get(this.activeTabId) : undefined
    if (!active?.view) return
    active.view.webContents.focus()
    active.view.webContents.sendInputEvent({
      type: 'keyDown',
      keyCode: key,
      modifiers: modifiers as Array<'cmd' | 'shift' | 'control'>
    })
    active.view.webContents.sendInputEvent({
      type: 'keyUp',
      keyCode: key,
      modifiers: modifiers as Array<'cmd' | 'shift' | 'control'>
    })
  }

  async requestPreview(tabId: string): Promise<void> {
    const record = this.tabs.get(tabId)
    if (record) await this.capturePreview(record)
  }

  list(): readonly TabSnapshot[] {
    return [...this.tabs.values()].map((record) => this.toSnapshot(record))
  }

  destroy(): void {
    for (const record of this.tabs.values()) {
      record.view?.webContents.close()
      record.view = null
    }
    this.tabs.clear()
  }

  private attachView(record: TabRecord): void {
    const view = new WebContentsView({
      webPreferences: {
        partition: TAB_PARTITION,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    record.view = view
    view.setBackgroundColor('#050507')
    this.wireEvents(record, view)

    if (checkNavigation(record.url)) {
      void view.webContents.loadURL(record.url)
    }

    // Popups become VELA tabs, never native windows (doc 12).
    view.webContents.setWindowOpenHandler(({ url }) => {
      if (checkNavigation(url)) this.create(url, true)
      return { action: 'deny' }
    })
  }

  private wireEvents(record: TabRecord, view: WebContentsView): void {
    const wc = view.webContents

    wc.on('page-title-updated', (_event, title) => {
      record.title = title
      this.publish()
    })
    wc.on('page-favicon-updated', (_event, favicons) => {
      record.faviconUrl = favicons[0] ?? null
      this.publish()
    })
    wc.on('did-start-loading', () => {
      record.isLoading = true
      this.publish()
    })
    wc.on('did-stop-loading', () => {
      record.isLoading = false
      record.url = wc.getURL()
      this.publish()
      void this.capturePreview(record)
    })
    wc.on('will-navigate', (event, url) => {
      if (!checkNavigation(url)) event.preventDefault()
    })
    wc.on('found-in-page', (_event, result) => {
      this.window.webContents.send(IpcEvents.FindResult, {
        tabId: record.id,
        matches: result.matches,
        activeMatch: result.activeMatchOrdinal
      })
    })
    wc.on('before-input-event', (event, input) => {
      if (process.env['VELA_DEBUG_INPUT'] !== undefined) {
        console.log('[input]', input.type, input.key, 'meta:', input.meta, 'ctrl:', input.control, 'shift:', input.shift)
      }
      const shortcut = matchShortcut(input)
      if (shortcut !== null) {
        event.preventDefault()
        this.window.webContents.send(IpcEvents.Shortcut, shortcut)
      }
    })
  }

  private applyBounds(view: WebContentsView): void {
    view.setBounds(this.contentBounds)
  }

  private async capturePreview(record: TabRecord): Promise<void> {
    if (!record.view || record.view.webContents.isDestroyed()) return
    try {
      const image = await record.view.webContents.capturePage()
      const size = image.getSize()
      if (size.width === 0) return
      const scaled = image.resize({ width: PREVIEW_WIDTH })
      record.previewVersion += 1
      this.window.webContents.send(IpcEvents.TabPreview, {
        tabId: record.id,
        dataUrl: `data:image/jpeg;base64,${scaled.toJPEG(PREVIEW_JPEG_QUALITY).toString('base64')}`,
        version: record.previewVersion
      })
      this.publish()
    } catch {
      // Capture can race with tab teardown; a missed preview is not an error.
    }
  }

  private toSnapshot(record: TabRecord): TabSnapshot {
    const wc = record.view?.webContents
    return {
      id: record.id,
      url: record.url,
      title: record.title,
      faviconUrl: record.faviconUrl,
      state: record.view ? 'awake' : 'asleep',
      isLoading: record.isLoading,
      isActive: record.id === this.activeTabId,
      canGoBack: wc?.navigationHistory.canGoBack() ?? false,
      canGoForward: wc?.navigationHistory.canGoForward() ?? false,
      previewVersion: record.previewVersion,
      createdAt: record.createdAt
    }
  }

  private publish(): void {
    if (this.window.isDestroyed()) return
    this.window.webContents.send(IpcEvents.TabsUpdated, this.list())
  }
}
