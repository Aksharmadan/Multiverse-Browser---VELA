import { app, BrowserWindow } from 'electron'
import { createMainWindow } from './windows/main-window'
import { TabManager } from './tabs/tab-manager'
import { DownloadManager } from './downloads/download-manager'
import { registerIpcHandlers } from './ipc/register'
import { applyGlobalSecurity, hardenTabSession } from './security/policy'

applyGlobalSecurity()

// Test isolation: e2e runs point userData at a throwaway directory so
// persisted state (multiverse mode, session) never leaks between runs.
if (process.env['VELA_USER_DATA'] !== undefined) {
  app.setPath('userData', process.env['VELA_USER_DATA'])
}

// Dev-only: expose CDP so the UI can be driven and inspected by tooling.
if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL'] !== undefined) {
  app.commandLine.appendSwitch('remote-debugging-port', '9223')
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  let tabManager: TabManager | null = null

  const boot = (): void => {
    const tabSession = hardenTabSession()
    const window = createMainWindow()
    tabManager = new TabManager(window)
    const downloadManager = new DownloadManager(window)
    downloadManager.attach(tabSession)
    registerIpcHandlers(window, tabManager, downloadManager)
    window.on('closed', () => {
      tabManager?.destroy()
      tabManager = null
    })
  }

  app.whenReady().then(boot)

  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows()
    if (window) {
      if (window.isMinimized()) window.restore()
      window.focus()
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) boot()
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
