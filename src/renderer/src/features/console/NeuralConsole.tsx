import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { classify } from '@/lib/intent'
import { springs, reducedFade } from '@/design/motion'
import { useTabStore } from '@/stores/tab-store'
import { useUiStore } from '@/stores/ui-store'
import { useWorkspaceStore } from '@/stores/workspace-store'

/** Subsequence fuzzy match: "wk" hits "work", "prj" hits "project". */
function fuzzyMatch(haystack: string, needle: string): boolean {
  let i = 0
  for (const char of haystack) {
    if (char === needle[i]) i += 1
    if (i === needle.length) return true
  }
  return i === needle.length
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

interface ConsoleResult {
  readonly id: string
  readonly label: string
  readonly hint: string
  readonly run: () => void
}

interface ConsoleColumn {
  readonly title: string
  readonly accent: string
  readonly results: readonly ConsoleResult[]
}

/**
 * The Neural Console (spec: ⌘K reimagined): a crystal sheet dropping from
 * above, results split live into floating columns instead of a flat list.
 * M1 columns: Tabs / Web / Commands. AI and Files join in M2.
 */
export function NeuralConsole(): React.JSX.Element {
  const open = useUiStore((state) => state.consoleOpen)
  const setOpen = useUiStore((state) => state.setConsoleOpen)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const tabs = useTabStore((state) => state.tabs)
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      requestAnimationFrame(() => input.current?.focus())
    }
  }, [open])

  const columns = useMemo<readonly ConsoleColumn[]>(() => {
    const q = query.trim().toLowerCase()
    const store = useTabStore.getState()
    const ui = useUiStore.getState()
    const close = (): void => ui.setConsoleOpen(false)

    const tabResults: ConsoleResult[] = tabs
      .filter((tab) => q === '' || tab.title.toLowerCase().includes(q) || tab.url.toLowerCase().includes(q))
      .slice(0, 6)
      .map((tab) => ({
        id: `tab-${tab.id}`,
        label: tab.title || tab.url,
        hint: hostnameOf(tab.url),
        run: () => {
          void store.activateTab(tab.id)
          close()
        }
      }))

    const intent = q === '' ? null : classify(query)
    const webResults: ConsoleResult[] =
      intent && intent.kind !== 'rejected'
        ? [
            {
              id: 'web-go',
              label: intent.kind === 'navigate' ? `Visit ${query.trim()}` : `Search “${query.trim()}”`,
              hint: intent.kind === 'navigate' ? 'open in new tab' : 'web search',
              run: () => {
                void store.openTab(intent.url)
                close()
              }
            }
          ]
        : []

    const commands: ConsoleResult[] = [
      {
        id: 'cmd-new-tab',
        label: 'New tab',
        hint: '⌘T',
        run: () => {
          void store.goHome()
          close()
        }
      },
      {
        id: 'cmd-close-tab',
        label: 'Close active tab',
        hint: '⌘W',
        run: () => {
          void store.closeActiveTab()
          close()
        }
      },
      {
        id: 'cmd-multiverse',
        label: 'Enter the Multiverse',
        hint: '⌘⇧M',
        run: () => {
          close()
          ui.setMultiverseOpen(true)
        }
      }
    ].filter((cmd) => q === '' || cmd.label.toLowerCase().includes(q))

    // Worlds: fuzzy session/planet switching (spec: nested realities).
    const workspaceStore = useWorkspaceStore.getState()
    const worldResults: ConsoleResult[] = workspaceStore.workspaces
      .filter((ws) => q === '' || fuzzyMatch(ws.name.toLowerCase(), q))
      .slice(0, 6)
      .map((ws) => ({
        id: `world-${ws.id}`,
        label: ws.name,
        hint:
          ws.id === workspaceStore.activeWorkspaceId
            ? 'current'
            : `${workspaceStore.tabCountOf(ws.id, tabs.map((tab) => tab.id))} tabs`,
        run: () => {
          workspaceStore.enterWorkspace(ws.id)
          close()
        }
      }))

    return [
      { title: 'Tabs', accent: 'var(--vela-electric)', results: tabResults },
      { title: 'Web', accent: 'var(--vela-ice)', results: webResults },
      { title: 'Worlds', accent: 'var(--vela-emerald)', results: worldResults },
      { title: 'Commands', accent: 'var(--vela-aurora)', results: commands }
    ]
  }, [query, tabs])

  const flat = columns.flatMap((column) => column.results)
  const [selected, setSelected] = useState(0)
  useEffect(() => setSelected(0), [query, open])

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="material-acrylic fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label="Neural Console"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reducedMotion ? reducedFade : { duration: 0.25 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            className="mx-auto mt-[12vh] w-[880px] max-w-[92vw]"
            initial={reducedMotion ? { opacity: 0 } : { y: -48, opacity: 0, filter: 'blur(12px)' }}
            animate={reducedMotion ? { opacity: 1 } : { y: 0, opacity: 1, filter: 'blur(0px)' }}
            exit={reducedMotion ? { opacity: 0 } : { y: -24, opacity: 0, filter: 'blur(8px)' }}
            transition={reducedMotion ? reducedFade : springs.glide}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="material-crystal rounded-[var(--radius-panel)] p-2">
              <input
                ref={input}
                type="text"
                aria-label="Console query"
                placeholder="Type to search tabs, the web, or commands…"
                value={query}
                spellCheck={false}
                className="w-full bg-transparent px-4 py-3.5 text-lg text-vela-white outline-none placeholder:text-vela-mist"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    setSelected((s) => Math.min(s + 1, flat.length - 1))
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    setSelected((s) => Math.max(s - 1, 0))
                  }
                  if (event.key === 'Enter') flat[selected]?.run()
                }}
              />
            </div>

            <div className="mt-3 grid grid-cols-4 gap-3">
              {columns.map((column, columnIndex) => (
                <motion.div
                  key={column.title}
                  className="material-glass min-h-32 rounded-[var(--radius-card)] p-3"
                  initial={reducedMotion ? { opacity: 0 } : { y: 16, opacity: 0 }}
                  animate={reducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
                  transition={
                    reducedMotion
                      ? reducedFade
                      : { ...springs.glide, delay: 0.05 + columnIndex * 0.04 }
                  }
                >
                  <div
                    className="mb-2 px-2 text-[11px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: column.accent }}
                  >
                    {column.title}
                  </div>
                  <ul role="listbox" aria-label={column.title}>
                    {column.results.length === 0 ? (
                      <li className="px-2 py-1.5 text-xs text-vela-mist/60">—</li>
                    ) : (
                      column.results.map((result) => {
                        const index = flat.indexOf(result)
                        const isSelected = index === selected
                        return (
                          <li key={result.id} role="option" aria-selected={isSelected}>
                            <button
                              type="button"
                              data-cursor="interactive"
                              className={`flex w-full items-baseline justify-between gap-2 rounded-[var(--radius-control)] px-2 py-1.5 text-left text-sm ${
                                isSelected
                                  ? 'bg-vela-electric/15 text-vela-white'
                                  : 'text-vela-mist hover:text-vela-white'
                              }`}
                              onClick={result.run}
                              onPointerEnter={() => setSelected(index)}
                            >
                              <span className="truncate">{result.label}</span>
                              <span className="shrink-0 font-mono text-[10px] opacity-50">
                                {result.hint}
                              </span>
                            </button>
                          </li>
                        )
                      })
                    )}
                  </ul>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
