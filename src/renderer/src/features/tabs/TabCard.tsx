import { memo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { TabSnapshot } from '@shared/models'
import { springs } from '@/design/motion'
import { useTabStore } from '@/stores/tab-store'
import { useUiStore } from '@/stores/ui-store'
import { useWorkspaceStore } from '@/stores/workspace-store'

interface TabCardProps {
  readonly tab: TabSnapshot
  readonly preview: string | undefined
}

/**
 * A tab as a floating Living Glass card (spec: Tab System): live preview
 * that zooms subtly on hover with a specular sweep, hover lift + tilt,
 * dissolve on close, a ⋯ menu to send the tab to another world, and Space
 * to Quick Peek it full-size.
 */
function TabCardImpl({ tab, preview }: TabCardProps): React.JSX.Element {
  const activateTab = useTabStore((state) => state.activateTab)
  const closeTab = useTabStore((state) => state.closeTab)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const setHoveredTab = useUiStore((state) => state.setHoveredTab)
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <motion.div
      layout={!reducedMotion}
      role="option"
      aria-selected={tab.isActive}
      aria-label={tab.title || tab.url}
      className={`group material-glass vela-no-drag relative h-24 w-36 shrink-0 cursor-none overflow-hidden rounded-[var(--radius-card)] ${
        tab.isActive ? 'ring-1 ring-vela-electric/60' : ''
      }`}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 24 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      exit={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.85, filter: 'blur(10px)', transition: springs.glide }
      }
      whileHover={reducedMotion ? undefined : { y: -6, rotateX: 4, transition: springs.glide }}
      whileTap={reducedMotion ? undefined : { scale: 0.96, transition: springs.snap }}
      transition={springs.glide}
      style={{ transformPerspective: 600 }}
      onClick={() => void activateTab(tab.id)}
      onPointerEnter={() => {
        setHoveredTab(tab.id)
        void window.vela.tabs.requestPreview(tab.id)
      }}
      onPointerLeave={() => {
        setHoveredTab(null)
        setMenuOpen(false)
      }}
      data-cursor="interactive"
    >
      {preview !== undefined ? (
        <motion.img
          src={preview}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-80"
          draggable={false}
          whileHover={reducedMotion ? undefined : { scale: 1.07 }}
          transition={springs.drift}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-vela-charcoal to-vela-graphite" />
      )}

      {/* Specular sweep across the glass on hover */}
      {reducedMotion ? null : (
        <div
          className="pointer-events-none absolute inset-0 -translate-x-full opacity-0 transition-all duration-700 group-hover:translate-x-full group-hover:opacity-100"
          style={{
            background:
              'linear-gradient(105deg, transparent 40%, rgba(244,244,246,0.13) 50%, transparent 60%)'
          }}
          aria-hidden="true"
        />
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/85 to-transparent px-2 pb-1.5 pt-4">
        {tab.faviconUrl !== null ? (
          <img src={tab.faviconUrl} alt="" className="h-3.5 w-3.5 rounded-sm" draggable={false} />
        ) : null}
        <span className="truncate text-[11px] text-vela-white/90">{tab.title || tab.url}</span>
      </div>

      {tab.isLoading ? (
        <motion.div
          className="absolute inset-x-0 top-0 h-0.5 bg-vela-electric"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      ) : null}

      <div className="absolute right-1.5 top-1.5 flex gap-1">
        <button
          type="button"
          aria-label={`Move ${tab.title || tab.url} to another world`}
          aria-expanded={menuOpen}
          data-cursor="interactive"
          className="flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-vela-mist opacity-0 hover:text-vela-white group-hover:opacity-100 focus-visible:opacity-100"
          onClick={(event) => {
            event.stopPropagation()
            setMenuOpen((open) => !open)
          }}
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="19" cy="12" r="2" />
          </svg>
        </button>
        <button
          type="button"
          aria-label={`Close ${tab.title || tab.url}`}
          data-cursor="interactive"
          className="flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-vela-mist opacity-0 hover:text-vela-white group-hover:opacity-100 focus-visible:opacity-100"
          onClick={(event) => {
            event.stopPropagation()
            void closeTab(tab.id)
          }}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="M1 1l8 8M9 1L1 9" />
          </svg>
        </button>
      </div>

      <AnimatePresence>
        {menuOpen ? <WorldMenu tabId={tab.id} onDone={() => setMenuOpen(false)} /> : null}
      </AnimatePresence>
    </motion.div>
  )
}

/** "Send to world…" — reassign the tab to a different world without closing it. */
function WorldMenu({
  tabId,
  onDone
}: {
  readonly tabId: string
  readonly onDone: () => void
}): React.JSX.Element {
  const workspaces = useWorkspaceStore((state) => state.workspaces)
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId)
  const assignTab = useWorkspaceStore((state) => state.assignTab)
  const others = workspaces.filter((ws) => ws.id !== activeWorkspaceId)

  return (
    <motion.div
      className="absolute inset-x-1 top-8 z-10 rounded-[var(--radius-control)] bg-black/85 p-1 backdrop-blur"
      role="menu"
      aria-label="Send to world"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={springs.snap}
      onClick={(event) => event.stopPropagation()}
    >
      <p className="px-2 py-0.5 text-[9px] uppercase tracking-widest text-vela-mist/60">
        send to world
      </p>
      {others.length === 0 ? (
        <p className="px-2 py-1 text-[10px] text-vela-mist/50">no other worlds yet</p>
      ) : (
        others.map((ws) => (
          <button
            key={ws.id}
            type="button"
            role="menuitem"
            data-cursor="interactive"
            className="flex w-full items-center gap-1.5 rounded px-2 py-1 text-left text-[11px] text-vela-white/80 hover:bg-vela-charcoal"
            onClick={() => {
              assignTab(tabId, ws.id)
              onDone()
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: ws.color }} />
            {ws.name}
          </button>
        ))
      )}
    </motion.div>
  )
}

/**
 * Snapshot arrays are rebuilt on every main-process push, so a naive memo
 * never hits — compare the fields that actually paint (doc 10).
 */
export const TabCard = memo(
  TabCardImpl,
  (prev, next) =>
    prev.preview === next.preview &&
    prev.tab.id === next.tab.id &&
    prev.tab.title === next.tab.title &&
    prev.tab.url === next.tab.url &&
    prev.tab.faviconUrl === next.tab.faviconUrl &&
    prev.tab.isActive === next.tab.isActive &&
    prev.tab.isLoading === next.tab.isLoading &&
    prev.tab.state === next.tab.state
)
