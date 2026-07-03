import { app, session, type Session } from 'electron'
import { isNavigableUrl } from '@shared/navigation'

/** Session partition hosting all tab WebContentsViews, kept apart from the UI session. */
export const TAB_PARTITION = 'persist:vela-tabs'

/**
 * Process-wide hardening (doc 12). Must run before app ready.
 */
export function applyGlobalSecurity(): void {
  app.enableSandbox()
}

/**
 * Deny-by-default permission policy for the tab session. Per-origin consent UI
 * lands in M2; until then everything sensitive is denied outright.
 */
export function hardenTabSession(): Session {
  const tabSession = session.fromPartition(TAB_PARTITION)
  tabSession.setPermissionRequestHandler((_wc, _permission, callback) => {
    callback(false)
  })
  return tabSession
}

/** Authoritative navigation gate for tab views. */
export function checkNavigation(url: string): boolean {
  return isNavigableUrl(url)
}
