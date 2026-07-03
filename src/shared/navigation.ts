/**
 * URL-vs-search classification for the universal search bar (doc 07).
 * Pure function — unit tested, shared by renderer (instant feedback) and
 * main (authoritative check before navigating).
 */

const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:\/\//i
const ALLOWED_SCHEMES = new Set(['http:', 'https:', 'about:'])
const HOSTNAME_PATTERN = /^([a-z0-9-]+\.)+[a-z]{2,}(:\d{1,5})?$/i
const IP_PATTERN = /^(\d{1,3}\.){3}\d{1,3}(:\d{1,5})?$/
const LOCALHOST_PATTERN = /^localhost(:\d{1,5})?$/i

export const DEFAULT_SEARCH_URL = 'https://duckduckgo.com/?q='

export type NavigationIntent =
  | { readonly kind: 'navigate'; readonly url: string }
  | { readonly kind: 'search'; readonly url: string; readonly query: string }
  | { readonly kind: 'rejected' }

export function classifyInput(raw: string, searchUrl: string = DEFAULT_SEARCH_URL): NavigationIntent {
  const input = raw.trim()
  if (input.length === 0) return { kind: 'rejected' }

  if (SCHEME_PATTERN.test(input) || input.startsWith('about:')) {
    try {
      const url = new URL(input)
      if (!ALLOWED_SCHEMES.has(url.protocol)) return { kind: 'rejected' }
      return { kind: 'navigate', url: url.toString() }
    } catch {
      return { kind: 'rejected' }
    }
  }

  const [hostPart] = input.split('/')
  const looksLikeHost =
    hostPart !== undefined &&
    !input.includes(' ') &&
    (HOSTNAME_PATTERN.test(hostPart) || IP_PATTERN.test(hostPart) || LOCALHOST_PATTERN.test(hostPart))

  if (looksLikeHost) {
    return { kind: 'navigate', url: `https://${input}` }
  }

  return {
    kind: 'search',
    query: input,
    url: `${searchUrl}${encodeURIComponent(input)}`
  }
}

/** Authoritative main-process gate: only these schemes may load in a tab view. */
export function isNavigableUrl(url: string): boolean {
  try {
    return ALLOWED_SCHEMES.has(new URL(url).protocol)
  } catch {
    return false
  }
}
