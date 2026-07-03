import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { springs, reducedFade } from '@/design/motion'
import { useUiStore } from '@/stores/ui-store'

/**
 * Find in page (⌘F) — browser table stakes. Lives in the chrome row, outside
 * the page's composited region, so it is never covered by the page itself.
 */
export function FindBar({ tabId }: { readonly tabId: string }): React.JSX.Element {
  const open = useUiStore((state) => state.findOpen)
  const setOpen = useUiStore((state) => state.setFindOpen)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<{ matches: number; active: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => input.current?.select())
    } else {
      setResult(null)
      void window.vela.tabs.stopFind(tabId)
    }
  }, [open, tabId])

  useEffect(
    () =>
      window.vela.tabs.onFindResult((find) => {
        if (find.tabId === tabId) setResult({ matches: find.matches, active: find.activeMatch })
      }),
    [tabId]
  )

  const search = (text: string, findNext: boolean, forward = true): void => {
    setQuery(text)
    if (text.trim().length === 0) {
      setResult(null)
      void window.vela.tabs.stopFind(tabId)
      return
    }
    void window.vela.tabs.find(tabId, text, forward, findNext)
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="material-glass pointer-events-auto mb-2 flex items-center gap-1 self-end rounded-full py-1 pl-4 pr-1.5"
          role="search"
          aria-label="Find in page"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0, transition: reducedFade } : { opacity: 0, y: -6 }}
          transition={reducedMotion ? reducedFade : springs.glide}
        >
          <input
            ref={input}
            type="text"
            aria-label="Find text"
            placeholder="Find in page…"
            value={query}
            spellCheck={false}
            className="w-48 bg-transparent text-[13px] text-vela-white outline-none placeholder:text-vela-mist/50"
            onChange={(event) => search(event.target.value, false)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') search(query, true, !event.shiftKey)
              if (event.key === 'Escape') setOpen(false)
            }}
          />
          <span className="min-w-12 text-center font-mono text-[10px] text-vela-mist" aria-live="polite">
            {result ? `${result.active}/${result.matches}` : ''}
          </span>
          <FindButton label="Previous match" d="M6 15l6-6 6 6" onClick={() => search(query, true, false)} />
          <FindButton label="Next match" d="M6 9l6 6 6-6" onClick={() => search(query, true, true)} />
          <FindButton label="Close find bar" d="M6 6l12 12M18 6L6 18" onClick={() => setOpen(false)} />
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

function FindButton({
  label,
  d,
  onClick
}: {
  readonly label: string
  readonly d: string
  readonly onClick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      data-cursor="interactive"
      className="flex h-7 w-7 items-center justify-center rounded-full text-vela-mist hover:text-vela-white"
      onClick={onClick}
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  )
}
