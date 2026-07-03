import { contextBridge, ipcRenderer } from 'electron'
import {
  IpcChannels,
  IpcEvents,
  type ShortcutId,
  type TabsCreatePayload,
  type VelaApi,
  type ZoomAction
} from '@shared/ipc'
import type {
  ContentBounds,
  DownloadSnapshot,
  FindResult,
  TabPreview,
  TabSnapshot
} from '@shared/models'

/**
 * The only door between worlds (doc 02). Exposes named async functions —
 * never ipcRenderer itself, never Node primitives. Frozen so page-side code
 * cannot monkey-patch the bridge.
 */
const api: VelaApi = {
  tabs: {
    create: (payload: TabsCreatePayload) =>
      ipcRenderer.invoke(IpcChannels.TabsCreate, payload) as Promise<string>,
    activate: (tabId: string) => ipcRenderer.invoke(IpcChannels.TabsActivate, tabId),
    close: (tabId: string) => ipcRenderer.invoke(IpcChannels.TabsClose, tabId),
    navigate: (tabId: string, url: string) =>
      ipcRenderer.invoke(IpcChannels.TabsNavigate, { tabId, url }),
    goBack: (tabId: string) => ipcRenderer.invoke(IpcChannels.TabsGoBack, tabId),
    goForward: (tabId: string) => ipcRenderer.invoke(IpcChannels.TabsGoForward, tabId),
    reload: (tabId: string) => ipcRenderer.invoke(IpcChannels.TabsReload, tabId),
    setContentBounds: (bounds: ContentBounds) =>
      ipcRenderer.invoke(IpcChannels.TabsSetContentBounds, bounds),
    requestPreview: (tabId: string) => ipcRenderer.invoke(IpcChannels.TabsRequestPreview, tabId),
    list: () => ipcRenderer.invoke(IpcChannels.TabsList) as Promise<readonly TabSnapshot[]>,
    deactivate: () => ipcRenderer.invoke(IpcChannels.TabsDeactivate),
    find: (tabId: string, text: string, forward: boolean, findNext: boolean) =>
      ipcRenderer.invoke(IpcChannels.TabsFind, { tabId, text, forward, findNext }),
    stopFind: (tabId: string) => ipcRenderer.invoke(IpcChannels.TabsStopFind, tabId),
    setZoom: (tabId: string, action: ZoomAction) =>
      ipcRenderer.invoke(IpcChannels.TabsSetZoom, { tabId, action }),
    onFindResult: (listener) => {
      const wrapped = (_event: unknown, result: FindResult): void => listener(result)
      ipcRenderer.on(IpcEvents.FindResult, wrapped)
      return () => ipcRenderer.removeListener(IpcEvents.FindResult, wrapped)
    },
    onUpdated: (listener) => {
      const wrapped = (_event: unknown, tabs: readonly TabSnapshot[]): void => listener(tabs)
      ipcRenderer.on(IpcEvents.TabsUpdated, wrapped)
      return () => ipcRenderer.removeListener(IpcEvents.TabsUpdated, wrapped)
    },
    onPreview: (listener) => {
      const wrapped = (_event: unknown, preview: TabPreview): void => listener(preview)
      ipcRenderer.on(IpcEvents.TabPreview, wrapped)
      return () => ipcRenderer.removeListener(IpcEvents.TabPreview, wrapped)
    }
  },
  shortcuts: {
    onTriggered: (listener) => {
      const wrapped = (_event: unknown, shortcut: ShortcutId): void => listener(shortcut)
      ipcRenderer.on(IpcEvents.Shortcut, wrapped)
      return () => ipcRenderer.removeListener(IpcEvents.Shortcut, wrapped)
    }
  },
  downloads: {
    list: () =>
      ipcRenderer.invoke(IpcChannels.DownloadsList) as Promise<readonly DownloadSnapshot[]>,
    reveal: (downloadId: string) => ipcRenderer.invoke(IpcChannels.DownloadsReveal, downloadId),
    onUpdated: (listener) => {
      const wrapped = (_event: unknown, downloads: readonly DownloadSnapshot[]): void =>
        listener(downloads)
      ipcRenderer.on(IpcEvents.DownloadsUpdated, wrapped)
      return () => ipcRenderer.removeListener(IpcEvents.DownloadsUpdated, wrapped)
    }
  },
  window: {
    minimize: () => ipcRenderer.invoke(IpcChannels.WindowMinimize),
    toggleMaximize: () => ipcRenderer.invoke(IpcChannels.WindowToggleMaximize),
    close: () => ipcRenderer.invoke(IpcChannels.WindowClose)
  }
}

contextBridge.exposeInMainWorld('vela', Object.freeze(api))

// Test-only escape hatch: the main-process handler exists solely when
// VELA_DEBUG_INPUT is set; in production this invoke simply rejects.
contextBridge.exposeInMainWorld(
  'velaDebug',
  Object.freeze({
    dispatchKey: (key: string, modifiers: readonly string[]) =>
      ipcRenderer.invoke('debug:dispatch-key', { key, modifiers })
  })
)
