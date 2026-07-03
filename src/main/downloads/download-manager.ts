import { shell, type BrowserWindow, type DownloadItem, type Session } from 'electron'
import { randomUUID } from 'node:crypto'
import type { DownloadSnapshot, DownloadState } from '@shared/models'
import { IpcEvents } from '@shared/ipc'

interface DownloadRecord {
  readonly id: string
  readonly item: DownloadItem | null
  snapshot: DownloadSnapshot
}

/**
 * Tracks every download on the tab session and streams progress to the
 * renderer (doc 07). The vault UI is a pure mirror of these pushes.
 */
export class DownloadManager {
  private readonly downloads = new Map<string, DownloadRecord>()

  constructor(private readonly window: BrowserWindow) {}

  attach(tabSession: Session): void {
    tabSession.on('will-download', (_event, item) => {
      const id = randomUUID()
      const record: DownloadRecord = {
        id,
        item,
        snapshot: this.toSnapshot(id, item, 'progressing', Date.now())
      }
      this.downloads.set(id, record)
      this.publish()

      item.on('updated', () => {
        record.snapshot = this.toSnapshot(id, item, 'progressing', record.snapshot.startedAt)
        this.publish()
      })
      item.once('done', (_doneEvent, state) => {
        const finalState: DownloadState =
          state === 'completed' ? 'completed' : state === 'cancelled' ? 'cancelled' : 'interrupted'
        record.snapshot = this.toSnapshot(id, item, finalState, record.snapshot.startedAt)
        this.publish()
      })
    })
  }

  list(): readonly DownloadSnapshot[] {
    return [...this.downloads.values()]
      .map((record) => record.snapshot)
      .sort((a, b) => b.startedAt - a.startedAt)
  }

  reveal(downloadId: string): void {
    const record = this.downloads.get(downloadId)
    if (record && record.snapshot.savePath.length > 0) {
      shell.showItemInFolder(record.snapshot.savePath)
    }
  }

  private toSnapshot(
    id: string,
    item: DownloadItem,
    state: DownloadState,
    startedAt: number
  ): DownloadSnapshot {
    return {
      id,
      filename: item.getFilename(),
      url: item.getURL(),
      state,
      receivedBytes: item.getReceivedBytes(),
      totalBytes: item.getTotalBytes(),
      savePath: item.getSavePath(),
      startedAt
    }
  }

  private publish(): void {
    if (this.window.isDestroyed()) return
    this.window.webContents.send(IpcEvents.DownloadsUpdated, this.list())
  }
}
