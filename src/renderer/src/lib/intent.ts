import { classifyInput, type NavigationIntent } from '@shared/navigation'
import { currentSearchUrl } from '@/stores/settings-store'

/**
 * Renderer-side classification: the pure shared classifier, fed with the
 * user's chosen search engine. Every search surface goes through this —
 * never through classifyInput directly.
 */
export function classify(raw: string): NavigationIntent {
  return classifyInput(raw, currentSearchUrl())
}
