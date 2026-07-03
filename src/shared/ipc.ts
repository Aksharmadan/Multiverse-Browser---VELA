/**
 * The IPC contract — the single source of truth for every channel that crosses
 * the process boundary. Main validates all incoming payloads against these shapes;
 * the renderer consumes them only through the typed `window.vela` bridge.
 * Adding a capability starts here (doc 02).
 */
import type {
  ContentBounds,
  DownloadSnapshot,
  FindResult,
  TabPreview,
  TabSnapshot
} from './models'

/** Renderer → main, request/response (ipcRenderer.invoke / ipcMain.handle). */
export const IpcChannels = {
  TabsCreate: 'tabs:create',
  TabsActivate: 'tabs:activate',
  TabsClose: 'tabs:close',
  TabsNavigate: 'tabs:navigate',
  TabsGoBack: 'tabs:go-back',
  TabsGoForward: 'tabs:go-forward',
  TabsReload: 'tabs:reload',
  TabsSetContentBounds: 'tabs:set-content-bounds',
  TabsRequestPreview: 'tabs:request-preview',
  TabsList: 'tabs:list',
  TabsDeactivate: 'tabs:deactivate',
  TabsFind: 'tabs:find',
  TabsStopFind: 'tabs:stop-find',
  TabsSetZoom: 'tabs:set-zoom',
  DownloadsList: 'downloads:list',
  DownloadsReveal: 'downloads:reveal',
  WindowMinimize: 'window:minimize',
  WindowToggleMaximize: 'window:toggle-maximize',
  WindowClose: 'window:close'
} as const

/** Main → renderer, push events (webContents.send). */
export const IpcEvents = {
  TabsUpdated: 'event:tabs-updated',
  TabPreview: 'event:tab-preview',
  DownloadsUpdated: 'event:downloads-updated',
  Shortcut: 'event:shortcut',
  FindResult: 'event:find-result'
} as const

export type ZoomAction = 'in' | 'out' | 'reset'

/**
 * Chords forwarded from tab WebContents via before-input-event. When a page
 * has keyboard focus the UI window never sees keystrokes — main intercepts
 * VELA's chords and replays them here so shortcuts work everywhere.
 */
export type ShortcutId =
  | 'multiverse'
  | 'console'
  | 'focus-search'
  | 'new-tab'
  | 'close-tab'
  | 'bookmark'
  | 'next-tab'
  | 'prev-tab'
  | 'find'
  | 'zoom-in'
  | 'zoom-out'
  | 'zoom-reset'
  | 'reopen-tab'
  | 'jump-1'
  | 'jump-2'
  | 'jump-3'
  | 'jump-4'
  | 'jump-5'
  | 'jump-6'
  | 'jump-7'
  | 'jump-8'
  | 'jump-9'

export interface TabsCreatePayload {
  readonly url: string
  readonly activate: boolean
}

/**
 * The complete surface exposed on `window.vela` by the preload bridge.
 * The preload implements it; the renderer consumes it. Neither side can drift
 * without a compile error.
 */
export interface VelaApi {
  readonly tabs: {
    create(payload: TabsCreatePayload): Promise<string>
    activate(tabId: string): Promise<void>
    close(tabId: string): Promise<void>
    navigate(tabId: string, url: string): Promise<void>
    goBack(tabId: string): Promise<void>
    goForward(tabId: string): Promise<void>
    reload(tabId: string): Promise<void>
    setContentBounds(bounds: ContentBounds): Promise<void>
    requestPreview(tabId: string): Promise<void>
    list(): Promise<readonly TabSnapshot[]>
    deactivate(): Promise<void>
    find(tabId: string, text: string, forward: boolean, findNext: boolean): Promise<void>
    stopFind(tabId: string): Promise<void>
    setZoom(tabId: string, action: ZoomAction): Promise<void>
    onUpdated(listener: (tabs: readonly TabSnapshot[]) => void): () => void
    onPreview(listener: (preview: TabPreview) => void): () => void
    onFindResult(listener: (result: FindResult) => void): () => void
  }
  readonly shortcuts: {
    onTriggered(listener: (shortcut: ShortcutId) => void): () => void
  }
  readonly downloads: {
    list(): Promise<readonly DownloadSnapshot[]>
    reveal(downloadId: string): Promise<void>
    onUpdated(listener: (downloads: readonly DownloadSnapshot[]) => void): () => void
  }
  readonly window: {
    minimize(): Promise<void>
    toggleMaximize(): Promise<void>
    close(): Promise<void>
  }
}
