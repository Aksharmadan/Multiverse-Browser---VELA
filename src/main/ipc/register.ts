import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron'
import { IpcChannels, type TabsCreatePayload } from '@shared/ipc'
import type { ContentBounds } from '@shared/models'
import type { TabManager } from '../tabs/tab-manager'
import type { DownloadManager } from '../downloads/download-manager'

/**
 * Every handler validates its sender and payload at the boundary (doc 12):
 * only the VELA UI frame may invoke, and malformed payloads are rejected
 * before touching any state.
 */
export function registerIpcHandlers(
  window: BrowserWindow,
  tabs: TabManager,
  downloads: DownloadManager
): void {
  const fromUi = (event: IpcMainInvokeEvent): boolean =>
    event.sender.id === window.webContents.id

  const handle = <T>(
    channel: string,
    handler: (event: IpcMainInvokeEvent, payload: unknown) => T
  ): void => {
    ipcMain.handle(channel, (event, payload: unknown) => {
      if (!fromUi(event)) throw new Error(`Rejected ${channel}: unknown sender`)
      return handler(event, payload)
    })
  }

  handle(IpcChannels.TabsCreate, (_event, payload) => {
    const p = payload as Partial<TabsCreatePayload> | undefined
    if (typeof p?.url !== 'string') throw new Error('tabs:create requires a url')
    return tabs.create(p.url, p.activate !== false)
  })

  handle(IpcChannels.TabsActivate, (_event, payload) => {
    tabs.activate(requireId(payload))
  })

  handle(IpcChannels.TabsClose, (_event, payload) => {
    tabs.close(requireId(payload))
  })

  handle(IpcChannels.TabsNavigate, (_event, payload) => {
    const p = payload as { tabId?: unknown; url?: unknown } | undefined
    if (typeof p?.tabId !== 'string' || typeof p?.url !== 'string') {
      throw new Error('tabs:navigate requires tabId and url')
    }
    tabs.navigate(p.tabId, p.url)
  })

  handle(IpcChannels.TabsGoBack, (_event, payload) => tabs.goBack(requireId(payload)))
  handle(IpcChannels.TabsGoForward, (_event, payload) => tabs.goForward(requireId(payload)))
  handle(IpcChannels.TabsReload, (_event, payload) => tabs.reload(requireId(payload)))

  handle(IpcChannels.TabsSetContentBounds, (_event, payload) => {
    const b = payload as Partial<ContentBounds> | undefined
    if (
      typeof b?.x !== 'number' ||
      typeof b.y !== 'number' ||
      typeof b.width !== 'number' ||
      typeof b.height !== 'number' ||
      ![b.x, b.y, b.width, b.height].every(Number.isFinite)
    ) {
      throw new Error('tabs:set-content-bounds requires finite numeric bounds')
    }
    tabs.setContentBounds({ x: b.x, y: b.y, width: b.width, height: b.height })
  })

  handle(IpcChannels.TabsRequestPreview, (_event, payload) =>
    tabs.requestPreview(requireId(payload))
  )

  handle(IpcChannels.TabsList, () => tabs.list())
  handle(IpcChannels.TabsDeactivate, () => tabs.deactivate())

  handle(IpcChannels.TabsFind, (_event, payload) => {
    const p = payload as { tabId?: unknown; text?: unknown; forward?: unknown; findNext?: unknown }
    if (typeof p?.tabId !== 'string' || typeof p?.text !== 'string') {
      throw new Error('tabs:find requires tabId and text')
    }
    tabs.find(p.tabId, p.text, p.forward !== false, p.findNext === true)
  })
  handle(IpcChannels.TabsStopFind, (_event, payload) => tabs.stopFind(requireId(payload)))
  handle(IpcChannels.TabsSetZoom, (_event, payload) => {
    const p = payload as { tabId?: unknown; action?: unknown }
    if (
      typeof p?.tabId !== 'string' ||
      (p.action !== 'in' && p.action !== 'out' && p.action !== 'reset')
    ) {
      throw new Error('tabs:set-zoom requires tabId and a valid action')
    }
    tabs.setZoom(p.tabId, p.action)
  })

  handle(IpcChannels.DownloadsList, () => downloads.list())
  handle(IpcChannels.DownloadsReveal, (_event, payload) => downloads.reveal(requireId(payload)))

  if (process.env['VELA_DEBUG_INPUT'] !== undefined) {
    handle('debug:dispatch-key', (_event, payload) => {
      const p = payload as { key?: unknown; modifiers?: unknown }
      if (typeof p?.key !== 'string' || !Array.isArray(p.modifiers)) {
        throw new Error('debug:dispatch-key requires key and modifiers')
      }
      tabs.debugDispatchKey(p.key, p.modifiers as string[])
    })
  }

  handle(IpcChannels.WindowMinimize, () => window.minimize())
  handle(IpcChannels.WindowToggleMaximize, () => {
    if (window.isMaximized()) window.unmaximize()
    else window.maximize()
  })
  handle(IpcChannels.WindowClose, () => window.close())
}

function requireId(payload: unknown): string {
  if (typeof payload !== 'string' || payload.length === 0) {
    throw new Error('Expected a tab id')
  }
  return payload
}
