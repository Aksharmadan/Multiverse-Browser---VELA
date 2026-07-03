import { AnimatePresence, motion } from 'framer-motion'
import { springs } from '@/design/motion'
import { useTabStore } from '@/stores/tab-store'
import { useUiStore } from '@/stores/ui-store'
import { useWorkspaceStore } from '@/stores/workspace-store'
import { TabCard } from './TabCard'

/**
 * The floating field of tab cards (spec: no horizontal tab strip). M1 lays
 * cards along a gentle arc at the bottom of the workspace; the full spatial
 * canvas with physics arrives in M3.
 */
export function TabDock(): React.JSX.Element | null {
  const allTabs = useTabStore((state) => state.tabs)
  const previews = useTabStore((state) => state.previews)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const assignments = useWorkspaceStore((state) => state.assignments)
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId)

  // The dock shows this world's tabs; other worlds' tabs live on their planets.
  const tabs = allTabs.filter((tab) => assignments[tab.id] === activeWorkspaceId)

  if (tabs.length === 0) return null

  return (
    <motion.div
      role="listbox"
      aria-label="Open tabs"
      aria-orientation="horizontal"
      className="pointer-events-auto flex max-w-[70vw] items-end gap-3 overflow-x-auto px-4 pb-1 pt-6"
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 32 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={springs.glide}
    >
      <AnimatePresence mode="popLayout">
        {tabs.map((tab) => (
          <TabCard key={tab.id} tab={tab} preview={previews[tab.id]} />
        ))}
      </AnimatePresence>
      <motion.button
        type="button"
        aria-label="New tab"
        data-cursor="interactive"
        className="material-glass flex h-24 w-12 shrink-0 items-center justify-center rounded-[var(--radius-card)] text-vela-mist hover:text-vela-white"
        whileHover={reducedMotion ? undefined : { y: -4, transition: springs.glide }}
        whileTap={reducedMotion ? undefined : { scale: 0.94, transition: springs.snap }}
        onClick={() => void useTabStore.getState().goHome()}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </motion.button>
    </motion.div>
  )
}
