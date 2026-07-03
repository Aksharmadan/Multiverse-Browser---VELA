import { motion } from 'framer-motion'
import { springs } from '@/design/motion'
import { useUiStore, type PanelId } from '@/stores/ui-store'
import { useDownloadStore, selectActiveDownloadCount } from '@/stores/download-store'

const items: readonly { id: PanelId; label: string; d: string }[] = [
  { id: 'ai', label: 'Intelligence', d: 'M12 3a9 9 0 1 0 9 9 M12 8v4l3 2' },
  { id: 'bookmarks', label: 'Bookmarks', d: 'M6 3h12v18l-6-4-6 4z' },
  { id: 'downloads', label: 'Downloads', d: 'M12 3v12m0 0 4-4m-4 4-4-4M5 21h14' },
  { id: 'history', label: 'History', d: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 3' },
  { id: 'notes', label: 'Notes', d: 'M5 4h14v16H5z M9 9h6M9 13h6' },
  {
    id: 'settings',
    label: 'Control Room',
    d: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1'
  }
]

/**
 * The floating glass rail. Every item opens a real panel; the portal at the
 * bottom opens the Multiverse. The rail's edge is ambient system status
 * (spec: glanceable, never a popup) — amber while downloads are in flight.
 */
export function Sidebar(): React.JSX.Element {
  const expanded = useUiStore((state) => state.sidebarExpanded)
  const setExpanded = useUiStore((state) => state.setSidebarExpanded)
  const activePanel = useUiStore((state) => state.activePanel)
  const togglePanel = useUiStore((state) => state.togglePanel)
  const setMultiverseOpen = useUiStore((state) => state.setMultiverseOpen)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const activeDownloads = useDownloadStore(selectActiveDownloadCount)

  return (
    <motion.nav
      aria-label="Sidebar"
      className="material-glass pointer-events-auto flex flex-col items-stretch gap-1 rounded-[var(--radius-panel)] p-2"
      style={
        activeDownloads > 0
          ? { boxShadow: 'var(--shadow-l1), inset 2px 0 0 0 rgba(251, 191, 36, 0.5)' }
          : undefined
      }
      animate={reducedMotion ? undefined : { width: expanded ? 176 : 56 }}
      transition={springs.glide}
      onPointerEnter={() => setExpanded(true)}
      onPointerLeave={() => setExpanded(false)}
    >
      {items.map((item) => {
        const isActive = activePanel === item.id
        const showBadge = item.id === 'downloads' && activeDownloads > 0
        return (
          <motion.button
            key={item.id}
            type="button"
            aria-label={item.label}
            aria-pressed={isActive}
            data-cursor="interactive"
            className={`relative flex h-10 items-center gap-3 overflow-hidden rounded-[var(--radius-control)] px-2.5 ${
              isActive
                ? 'bg-vela-electric/15 text-vela-ice'
                : 'text-vela-mist hover:bg-vela-charcoal/60 hover:text-vela-white'
            }`}
            whileTap={reducedMotion ? undefined : { scale: 0.95, transition: springs.snap }}
            onClick={() => togglePanel(item.id)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
              aria-hidden="true"
            >
              <path d={item.d} />
            </svg>
            <motion.span
              className="whitespace-nowrap text-[13px]"
              animate={{ opacity: expanded ? 1 : 0 }}
              transition={{ duration: 0.15 }}
            >
              {item.label}
            </motion.span>
            {showBadge ? (
              <motion.span
                className="absolute left-6 top-2 h-1.5 w-1.5 rounded-full bg-vela-amber"
                animate={reducedMotion ? undefined : { opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                aria-hidden="true"
              />
            ) : null}
          </motion.button>
        )
      })}

      <div className="mx-2 my-1 h-px bg-vela-mist/15" aria-hidden="true" />

      <motion.button
        type="button"
        aria-label="Multiverse — switch reality (⌘⇧M)"
        data-cursor="interactive"
        className="flex h-10 items-center gap-3 overflow-hidden rounded-[var(--radius-control)] px-2.5 text-vela-aurora/80 hover:bg-vela-aurora/10 hover:text-vela-aurora"
        whileTap={reducedMotion ? undefined : { scale: 0.95, transition: springs.snap }}
        onClick={() => setMultiverseOpen(true)}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="shrink-0"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8" />
          <ellipse cx="12" cy="12" rx="8" ry="3" />
        </svg>
        <motion.span
          className="whitespace-nowrap text-[13px]"
          animate={{ opacity: expanded ? 1 : 0 }}
          transition={{ duration: 0.15 }}
        >
          Multiverse
        </motion.span>
      </motion.button>
    </motion.nav>
  )
}
