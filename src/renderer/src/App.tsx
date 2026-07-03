import { useEffect, useRef, type RefObject } from 'react'
import { AnimatePresence, motion, useSpring, useTransform } from 'framer-motion'
import { SceneRoot } from '@/scene/SceneRoot'
import { CursorAura } from '@/components/CursorAura'
import { UniversalSearchBar } from '@/features/search/UniversalSearchBar'
import { NeuralConsole } from '@/features/console/NeuralConsole'
import { TabDock } from '@/features/tabs/TabDock'
import { QuickPeek } from '@/features/tabs/QuickPeek'
import { AiOrb } from '@/components/AiOrb'
import { ContentFrame } from '@/features/tabs/ContentFrame'
import { Sidebar } from '@/features/sidebar/Sidebar'
import { SidePanel } from '@/features/sidebar/SidePanel'
import { MultiverseSelector, ModeTransitionVeil } from '@/features/multiverse/MultiverseSelector'
import { TerminalShell } from '@/features/multiverse/TerminalShell'
import { RealityBoundary, Toast } from '@/features/multiverse/RealityBoundary'
import { PaperwhiteShell } from '@/features/multiverse/PaperwhiteShell'
import { CockpitShell } from '@/features/multiverse/CockpitShell'
import { NightfallShell } from '@/features/multiverse/NightfallShell'
import type { MultiverseModeId } from '@shared/models'
import { RealityLayer } from '@/components/RealityLayer'
import { Galaxy } from '@/features/galaxy/Galaxy'
import { useWorkspaceStore } from '@/stores/workspace-store'
import { useLaunchSequence } from '@/features/launch/useLaunchSequence'
import { useKeyboardMap } from '@/lib/useKeyboardMap'
import { installPointerTracking, pointerX, pointerY } from '@/lib/pointer'
import { springs } from '@/design/motion'
import { parallax } from '@/design/tokens'
import { useUiStore, installReducedMotionSync } from '@/stores/ui-store'
import { useTabStore, selectActiveTab, installTabSync } from '@/stores/tab-store'
import { installDownloadSync } from '@/stores/download-store'

/**
 * The VELA shell: Layer 2 of the compositor (doc 02), and the Multiverse
 * host — each reality is a distinct shell around the same tab session.
 * Chrome parallax runs only on the home surface: the WebContentsView is
 * positioned by measured bounds, and transforms would shear the page away
 * from its glass frame.
 */
export function App(): React.JSX.Element {
  const launchPhase = useUiStore((state) => state.launchPhase)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const mode = useUiStore((state) => state.mode)
  const activePanel = useUiStore((state) => state.activePanel)
  const activeTab = useTabStore(selectActiveTab)
  const level = useWorkspaceStore((state) => state.level)
  const activeWorkspace = useWorkspaceStore((state) =>
    state.workspaces.find((ws) => ws.id === state.activeWorkspaceId)
  )
  const searchInput = useRef<HTMLInputElement>(null)

  const ascendToGalaxy = (): void => {
    // Leaving a world detaches its page — the tab stays awake on its planet.
    void useTabStore.getState().goHome()
    useWorkspaceStore.getState().ascend()
  }

  useLaunchSequence()
  useKeyboardMap(searchInput)

  useEffect(() => {
    installPointerTracking()
    installReducedMotionSync()
    const offTabs = installTabSync()
    const offDownloads = installDownloadSync()
    return () => {
      offTabs()
      offDownloads()
    }
  }, [])

  const springX = useSpring(pointerX, { stiffness: 120, damping: 22, mass: 1.2 })
  const springY = useSpring(pointerY, { stiffness: 120, damping: 22, mass: 1.2 })
  const chromeX = useTransform(springX, (v) => -v * parallax.chrome)
  const chromeY = useTransform(springY, (v) => -v * parallax.chrome)

  const inWorkspace = launchPhase === 'workspace'
  const hasActivePage = activeTab !== undefined
  const parallaxOn = !reducedMotion && !hasActivePage && mode === 'aether'

  // Fail-safe (learned the hard way): the WebContentsView composites above
  // everything, and only a mounted content frame gives it real bounds. In any
  // state without one — galaxy overview, launch, transitions — force-collapse
  // it so a stale page can never sit as a dead black slab over the UI.
  const pageFramed = inWorkspace && hasActivePage && level === 'nested'
  useEffect(() => {
    if (!pageFramed) {
      void window.vela.tabs.setContentBounds({ x: 0, y: 0, width: 0, height: 0 })
    }
  }, [pageFramed])

  return (
    <div className="relative h-full w-full overflow-hidden bg-vela-black">
      <SceneRoot />

      {/* Frameless-window drag strip along the top edge */}
      <div className="vela-drag absolute inset-x-0 top-0 z-10 h-10" />

      <AnimatePresence mode="wait">
        {inWorkspace && mode === 'aether' ? (
          <motion.div
            key="aether"
            className="pointer-events-none absolute inset-0 z-20 flex flex-col p-4 pt-3"
            style={parallaxOn ? { x: chromeX, y: chromeY } : undefined}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={reducedMotion ? { duration: 0.4 } : { ...springs.glide, delay: 0.1 }}
          >
            <div className="flex min-h-0 flex-1 gap-4">
              <div className="flex flex-col justify-center pt-8">
                <Sidebar />
              </div>

              <AnimatePresence>
                {activePanel !== null ? (
                  <div className="flex flex-col justify-center py-8">
                    <SidePanel panel={activePanel} />
                  </div>
                ) : null}
              </AnimatePresence>

              <div className="min-h-0 min-w-0 flex-1">
                <RealityLayer
                  level={level}
                  onAscend={ascendToGalaxy}
                  ascendLabel="return to galaxy"
                  accent={activeWorkspace?.color ?? '#a5d8ff'}
                  breadcrumbClassName="material-glass mt-1 text-vela-mist hover:text-vela-white"
                  overview={<Galaxy />}
                  nested={
                    <div className="flex h-full min-h-0 flex-col">
                      <div className="min-h-0 flex-1">
                        {hasActivePage ? (
                          <ContentFrame tab={activeTab} />
                        ) : (
                          <Home searchInput={searchInput} worldName={activeWorkspace?.name} />
                        )}
                      </div>
                      <div className="flex justify-center">
                        <TabDock />
                      </div>
                    </div>
                  }
                />
              </div>
            </div>
          </motion.div>
        ) : null}

        {inWorkspace && mode !== 'aether' ? (
          <motion.div
            key={mode}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <RealityBoundary realityName={mode}>
              {mode === 'terminal' ? <TerminalShell searchInput={searchInput} /> : null}
              {mode === 'paperwhite' ? <PaperwhiteShell searchInput={searchInput} /> : null}
              {mode === 'cockpit' ? <CockpitShell searchInput={searchInput} /> : null}
              {mode === 'nightfall' ? <NightfallShell searchInput={searchInput} /> : null}
            </RealityBoundary>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* The way between worlds is always visible — no reality traps you. */}
      {inWorkspace ? <RealityPortalButton mode={mode} /> : null}

      <NeuralConsole />
      <QuickPeek />
      <MultiverseSelector />
      <ModeTransitionVeil />
      <Toast />
      <CursorAura />

      {/* The AI orb — a crisp DOM presence, Aether only (other realities have
          their own chrome and the always-present reality portal). */}
      {inWorkspace && mode === 'aether' ? <AiOrb /> : null}
    </div>
  )
}

/**
 * Always-visible portal between realities (top-right, every mode). The
 * sidebar's portal only exists in Aether; this one exists everywhere.
 */
function RealityPortalButton({ mode }: { readonly mode: MultiverseModeId }): React.JSX.Element {
  const setMultiverseOpen = useUiStore((state) => state.setMultiverseOpen)
  const light = mode === 'paperwhite'
  return (
    <button
      type="button"
      aria-label="Change reality (⌘⇧M)"
      data-cursor="interactive"
      title="Multiverse — ⌘⇧M"
      className={`vela-no-drag absolute right-4 top-3 z-40 flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
        light
          ? 'border-black/15 bg-white/70 text-black/50 hover:text-black'
          : 'border-vela-mist/20 bg-black/30 text-vela-mist hover:text-vela-white'
      }`}
      onClick={() => setMultiverseOpen(true)}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <ellipse cx="12" cy="12" rx="8" ry="3" />
      </svg>
    </button>
  )
}

function Home({
  searchInput,
  worldName
}: {
  readonly searchInput: RefObject<HTMLInputElement>
  readonly worldName?: string | undefined
}): React.JSX.Element {
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  return (
    <div className="pointer-events-auto flex h-full flex-col items-center justify-center gap-8">
      <motion.h1
        className="select-none text-5xl font-semibold uppercase tracking-[0.18em] text-vela-white/95"
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(8px)' }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={reducedMotion ? { duration: 0.4 } : { ...springs.drift, delay: 0.15 }}
      >
        {worldName ?? 'Vela'}
      </motion.h1>
      <motion.div
        className="w-[560px] max-w-[80vw]"
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scaleX: 0.2, filter: 'blur(6px)' }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scaleX: 1, filter: 'blur(0px)' }}
        transition={reducedMotion ? { duration: 0.4 } : { ...springs.glide, delay: 0.25 }}
      >
        <UniversalSearchBar ref={searchInput} />
      </motion.div>
      <motion.p
        className="text-xs text-vela-mist"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.5 }}
      >
        <kbd className="rounded border border-vela-mist/25 px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
        <span className="ml-2">Neural Console</span>
        <span className="mx-3 text-vela-mist/40">·</span>
        <kbd className="rounded border border-vela-mist/25 px-1.5 py-0.5 font-mono text-[10px]">⌘⇧M</kbd>
        <span className="ml-2">Multiverse</span>
      </motion.p>
    </div>
  )
}
