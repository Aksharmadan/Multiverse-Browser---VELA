/**
 * Domain models shared across main and renderer.
 * This module must remain free of Electron and DOM imports (doc 01, rule 1).
 */

export type TabState = 'materializing' | 'awake' | 'asleep' | 'waking'

export interface TabSnapshot {
  readonly id: string
  readonly url: string
  readonly title: string
  readonly faviconUrl: string | null
  readonly state: TabState
  readonly isLoading: boolean
  readonly isActive: boolean
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  /** Bumped whenever a fresh preview image is available for this tab. */
  readonly previewVersion: number
  readonly createdAt: number
}

export interface TabPreview {
  readonly tabId: string
  /** JPEG data URL, ≤480px wide (doc 07). */
  readonly dataUrl: string
  readonly version: number
}

export interface ContentBounds {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'done'

export type DownloadState = 'progressing' | 'completed' | 'cancelled' | 'interrupted'

export interface DownloadSnapshot {
  readonly id: string
  readonly filename: string
  readonly url: string
  readonly state: DownloadState
  readonly receivedBytes: number
  readonly totalBytes: number
  readonly savePath: string
  readonly startedAt: number
}

/** A Multiverse mode is a distinct shell around the same browsing engine. */
export type MultiverseModeId = 'aether' | 'terminal' | 'paperwhite' | 'cockpit' | 'nightfall'

export interface FindResult {
  readonly tabId: string
  readonly matches: number
  readonly activeMatch: number
}

export type ThemeId =
  | 'deep-space'
  | 'aurora'
  | 'rain'
  | 'ocean'
  | 'minimal-gradient'
