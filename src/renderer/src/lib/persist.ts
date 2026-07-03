/**
 * Tiny localStorage persistence for renderer-owned preferences and lists.
 * Interim adapter — moves behind the main-process SQLite StorageAdapter in M2
 * (doc 06) without changing call sites.
 */

export function loadPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`vela:${key}`)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function savePersisted(key: string, value: unknown): void {
  try {
    localStorage.setItem(`vela:${key}`, JSON.stringify(value))
  } catch {
    // Storage quota or serialization failure — never crash UI over a pref.
  }
}
