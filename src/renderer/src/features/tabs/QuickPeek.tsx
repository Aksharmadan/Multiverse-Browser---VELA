import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { springs, reducedFade } from '@/design/motion'
import { useTabStore } from '@/stores/tab-store'
import { useUiStore } from '@/stores/ui-store'

/**
 * Quick Peek (spec: signature features): hold Space while hovering a tab
 * card to see its live preview full-size — release to drop back, no tab
 * switch, no layout change. The webview collapses while peeking
 * (useContentBounds) so the overlay is never covered.
 */
export function QuickPeek(): React.JSX.Element {
  const peekOpen = useUiStore((state) => state.peekOpen)
  const hoveredTabId = useUiStore((state) => state.hoveredTabId)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const tab = useTabStore((state) => state.tabs.find((t) => t.id === hoveredTabId))
  const preview = useTabStore((state) =>
    hoveredTabId !== null ? state.previews[hoveredTabId] : undefined
  )

  useEffect(() => {
    const isTyping = (target: EventTarget | null): boolean =>
      target instanceof HTMLElement &&
      target.closest('input, textarea, [contenteditable]') !== null

    const onKeyDown = (event: KeyboardEvent): void => {
      const ui = useUiStore.getState()
      if (event.code === 'Space' && ui.hoveredTabId !== null && !isTyping(event.target)) {
        event.preventDefault()
        if (!ui.peekOpen) ui.setPeekOpen(true)
      }
    }
    const onKeyUp = (event: KeyboardEvent): void => {
      if (event.code === 'Space') useUiStore.getState().setPeekOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  return (
    <AnimatePresence>
      {peekOpen && tab ? (
        <motion.div
          className="material-acrylic pointer-events-none fixed inset-0 z-40 flex items-center justify-center"
          role="dialog"
          aria-label={`Peek: ${tab.title || tab.url}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reducedFade}
        >
          <motion.div
            className="material-glass w-[72vw] max-w-[1100px] overflow-hidden rounded-[var(--radius-panel)]"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
            transition={reducedMotion ? reducedFade : springs.glide}
          >
            {preview !== undefined ? (
              <img src={preview} alt="" className="block w-full" draggable={false} />
            ) : (
              <div className="flex h-[50vh] items-center justify-center text-sm text-vela-mist">
                no preview yet — visit the tab once
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3 px-4 py-2.5">
              <span className="truncate text-[13px] text-vela-white/90">{tab.title || tab.url}</span>
              <span className="shrink-0 font-mono text-[10px] text-vela-mist/70">
                release space to close
              </span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
