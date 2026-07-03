import { useEffect, type RefObject } from 'react'
import { useUiStore } from '@/stores/ui-store'

const ZERO_BOUNDS = { x: 0, y: 0, width: 0, height: 0 } as const

/**
 * Reports the measured region to main, which composites the live
 * WebContentsView into exactly that rectangle (doc 07). The view collapses
 * whenever an overlay owns the screen (console, multiverse selector, mode
 * transition) — the page must never paint above VELA's own surfaces.
 */
export function useContentBounds(region: RefObject<HTMLDivElement>, tabId: string): void {
  const consoleOpen = useUiStore((state) => state.consoleOpen)
  const multiverseOpen = useUiStore((state) => state.multiverseOpen)
  const modeTransition = useUiStore((state) => state.modeTransition)
  const peekOpen = useUiStore((state) => state.peekOpen)

  const covered = consoleOpen || multiverseOpen || peekOpen || modeTransition !== 'idle'

  useEffect(() => {
    const node = region.current
    if (!node) return

    const report = (): void => {
      if (covered) {
        void window.vela.tabs.setContentBounds(ZERO_BOUNDS)
        return
      }
      const rect = node.getBoundingClientRect()
      void window.vela.tabs.setContentBounds({
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height
      })
    }

    report()
    const observer = new ResizeObserver(report)
    observer.observe(node)
    window.addEventListener('resize', report)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', report)
      void window.vela.tabs.setContentBounds(ZERO_BOUNDS)
    }
  }, [covered, region, tabId])
}
