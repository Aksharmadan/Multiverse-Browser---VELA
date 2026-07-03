import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import type { TabSnapshot } from '@shared/models'
import { springs } from '@/design/motion'
import { useUiStore } from '@/stores/ui-store'
import { useTabStore } from '@/stores/tab-store'
import {
  useWorkspaceStore,
  activityOf,
  type Workspace
} from '@/stores/workspace-store'

/**
 * Aether's overview layer (spec: projects become planets — for real now).
 * Each workspace is a planet: size and glow follow activity, its tabs orbit
 * as favicon moons. Entering one is a descend through RealityLayer + camera
 * dolly, not a page swap.
 */
export function Galaxy(): React.JSX.Element {
  const workspaces = useWorkspaceStore((state) => state.workspaces)
  const tabs = useTabStore((state) => state.tabs)

  // Every world revolves around the galactic core on its own slow orbit.
  // A lone world rests at the core; siblings spread from the top of the ring.
  const orbits = useMemo(() => {
    const map = new Map<string, { radius: number; phase: number; duration: number }>()
    const count = workspaces.length
    workspaces.forEach((workspace, index) => {
      const seed = hashOf(workspace.id)
      map.set(workspace.id, {
        radius: count === 1 ? 0 : 24 + (seed % 3) * 3,
        phase: -90 + (index / count) * 360 + (seed % 14),
        duration: 200 + index * 35 + (seed % 40)
      })
    })
    return map
  }, [workspaces])

  return (
    <div className="pointer-events-auto relative h-full w-full" aria-label="Galaxy — your worlds">
      <div className="pointer-events-none absolute inset-x-0 top-10 text-center">
        <h1 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-vela-mist/70">
          Your galaxy
        </h1>
      </div>

      {/* Galactic core: the gravitational heart everything revolves around. */}
      <div
        className="pointer-events-none absolute left-1/2 top-[46%] h-[42vmin] w-[42vmin] -translate-x-1/2 -translate-y-1/2"
        style={{
          background:
            'radial-gradient(circle, rgba(165,216,255,0.10) 0%, rgba(167,139,250,0.05) 38%, transparent 68%)'
        }}
        aria-hidden="true"
      />

      <ul className="contents" aria-label="Worlds">
        {workspaces.map((workspace) => (
          <Planet
            key={workspace.id}
            workspace={workspace}
            tabs={tabs.filter(
              (tab) => useWorkspaceStore.getState().assignments[tab.id] === workspace.id
            )}
            orbit={orbits.get(workspace.id) ?? { radius: 0, phase: 0, duration: 220 }}
          />
        ))}
      </ul>

      <NewWorldButton />
    </div>
  )
}

interface Orbit {
  readonly radius: number
  readonly phase: number
  readonly duration: number
}

function Planet({
  workspace,
  tabs,
  orbit
}: {
  readonly workspace: Workspace
  readonly tabs: readonly TabSnapshot[]
  readonly orbit: Orbit
}): React.JSX.Element {
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const enterWorkspace = useWorkspaceStore((state) => state.enterWorkspace)
  const deleteWorkspace = useWorkspaceStore((state) => state.deleteWorkspace)
  const activateTab = useTabStore((state) => state.activateTab)

  const activity = activityOf(workspace, tabs.length)
  const size = Math.min(64 + tabs.length * 10, 136)
  const moons = tabs.slice(0, 5)
  const empty = tabs.length === 0

  // Revolution around the galactic core: an orbit wrapper rotates over
  // minutes, the arm holds the radius, and a counter-rotation keeps the
  // planet and its label upright. Compositor-only transforms throughout.
  const revolve = orbit.radius > 0
  const phaseDelay = `${-(((orbit.phase + 90) % 360) / 360) * orbit.duration}s`
  const orbitStyle: React.CSSProperties =
    revolve && !reducedMotion
      ? { animation: `vela-revolve ${orbit.duration}s linear infinite`, animationDelay: phaseDelay }
      : { transform: `rotate(${orbit.phase}deg)` }
  const counterStyle: React.CSSProperties =
    revolve && !reducedMotion
      ? {
          animation: `vela-revolve ${orbit.duration}s linear infinite reverse`,
          animationDelay: phaseDelay
        }
      : { transform: `rotate(${-orbit.phase}deg)` }

  return (
    <motion.li
      className="absolute left-1/2 top-[46%] list-none"
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={springs.drift}
    >
      <span className="block" style={revolve ? orbitStyle : undefined} aria-hidden={false}>
        <span
          className="block"
          style={{ transform: `translate(${orbit.radius}vmin, 0) translate(-50%, -50%)` }}
        >
          <span className="block" style={revolve ? counterStyle : undefined}>
            <PlanetBody />
          </span>
        </span>
      </span>
    </motion.li>
  )

  function PlanetBody(): React.JSX.Element {
    return (
      <div className="group relative flex flex-col items-center gap-2.5">
        <motion.button
          type="button"
          data-cursor="interactive"
          aria-label={`Enter ${workspace.name} — ${tabs.length} tab${tabs.length === 1 ? '' : 's'}`}
          // The hit box stays static — only the visual inside floats. A
          // perpetually-moving click target is a real usability bug (and
          // Playwright rightly refuses to click one).
          className="relative rounded-full"
          style={{ width: size, height: size }}
          whileHover={reducedMotion ? undefined : { scale: 1.08 }}
          whileTap={reducedMotion ? undefined : { scale: 0.96 }}
          onClick={() => enterWorkspace(workspace.id)}
        >
          {/* Hover halo: a faint ring blooms around the world */}
          <span
            className="pointer-events-none absolute -inset-3 rounded-full border opacity-0 transition-all duration-500 group-hover:-inset-4 group-hover:opacity-100"
            style={{ borderColor: `${workspace.color}55` }}
            aria-hidden="true"
          />
          <motion.span
            className="pointer-events-none absolute inset-0 block rounded-full"
            style={{
              background: `radial-gradient(circle at 32% 30%, ${workspace.color}cc 0%, ${workspace.color}55 34%, #101014 78%)`,
              boxShadow: `0 0 ${24 + activity * 56}px ${workspace.color}${alphaHex(activity * 0.5)}, inset -${size / 8}px -${size / 10}px ${size / 3}px rgba(0,0,0,0.55)`
            }}
            animate={
              reducedMotion
                ? undefined
                : {
                    y: [0, -4, 0],
                    transition: {
                      duration: 6 + (hashOf(workspace.id) % 4),
                      repeat: Infinity,
                      ease: 'easeInOut'
                    }
                  }
            }
            aria-hidden="true"
          />
          {/* Moons: the world's tabs in orbit. Click one to land on it. */}
          {!reducedMotion &&
            moons.map((tab, index) => (
              <span
                key={tab.id}
                className="absolute inset-0"
                style={{
                  animation: `vela-orbit ${14 + index * 5}s linear infinite`,
                  animationDelay: `${index * -3.5}s`
                }}
                aria-hidden="true"
              >
                <span
                  role="button"
                  tabIndex={-1}
                  data-cursor="interactive"
                  title={tab.title || tab.url}
                  className="absolute left-1/2 flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-vela-mist/25 bg-vela-charcoal"
                  style={{ top: -10, translate: '-50% 0' }}
                  onClick={(event) => {
                    event.stopPropagation()
                    void activateTab(tab.id)
                  }}
                >
                  {tab.faviconUrl !== null ? (
                    <img src={tab.faviconUrl} alt="" className="h-3 w-3" draggable={false} />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-vela-mist/60" />
                  )}
                </span>
              </span>
            ))}
        </motion.button>

        <span className="flex items-center gap-1.5 text-[12px] text-vela-white/85">
          {workspace.name}
          <span className="font-mono text-[10px] text-vela-mist/60">{tabs.length}</span>
        </span>

        {empty ? (
          <button
            type="button"
            data-cursor="interactive"
            aria-label={`Delete ${workspace.name}`}
            className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-vela-mist opacity-0 hover:text-vela-rose group-hover:opacity-100 focus-visible:opacity-100"
            onClick={() => deleteWorkspace(workspace.id)}
          >
            <svg width="9" height="9" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M1 1l8 8M9 1L1 9" />
            </svg>
          </button>
        ) : null}
      </div>
    )
  }
}

function NewWorldButton(): React.JSX.Element {
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace)
  const enterWorkspace = useWorkspaceStore((state) => state.enterWorkspace)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')

  const commit = (): void => {
    const workspace = createWorkspace(name.trim().length > 0 ? name.trim() : undefined)
    setNaming(false)
    setName('')
    enterWorkspace(workspace.id)
  }

  return (
    <div className="absolute bottom-10 left-1/2 -translate-x-1/2">
      {naming ? (
        <div className="material-glass flex items-center gap-2 rounded-full py-1.5 pl-4 pr-1.5">
          <input
            autoFocus
            type="text"
            aria-label="New world name"
            placeholder="Name this world…"
            value={name}
            className="w-44 bg-transparent text-[13px] text-vela-white outline-none placeholder:text-vela-mist/50"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commit()
              if (event.key === 'Escape') setNaming(false)
            }}
          />
          <button
            type="button"
            data-cursor="interactive"
            aria-label="Create world"
            className="rounded-full bg-vela-electric/20 px-3 py-1 text-[12px] text-vela-ice"
            onClick={commit}
          >
            create
          </button>
        </div>
      ) : (
        <motion.button
          type="button"
          data-cursor="interactive"
          aria-label="New world"
          className="material-glass flex items-center gap-2 rounded-full px-4 py-2 text-[12px] text-vela-mist hover:text-vela-white"
          whileHover={reducedMotion ? undefined : { y: -2, transition: springs.glide }}
          whileTap={reducedMotion ? undefined : { scale: 0.95 }}
          onClick={() => setNaming(true)}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          new world
        </motion.button>
      )}
    </div>
  )
}

function hashOf(id: string): number {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

function alphaHex(alpha: number): string {
  return Math.round(Math.min(Math.max(alpha, 0), 1) * 255)
    .toString(16)
    .padStart(2, '0')
}
