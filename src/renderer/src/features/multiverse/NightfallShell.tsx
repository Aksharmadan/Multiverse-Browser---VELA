import { useMemo, useState, type RefObject } from 'react'
import { classify } from '@/lib/intent'
import type { TabSnapshot } from '@shared/models'
import { useTabStore, selectActiveTab } from '@/stores/tab-store'
import { useWorkspaceStore, type Workspace } from '@/stores/workspace-store'
import { useUiStore } from '@/stores/ui-store'
import { RealityLayer } from '@/components/RealityLayer'
import { PagePane } from '@/features/tabs/PagePane'
import { loadPersisted, savePersisted } from '@/lib/persist'

/** Slow-rising warm embers — cheap DOM particles on GPU transforms. */
function Embers(): React.JSX.Element | null {
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const embers = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 1.5 + Math.random() * 2.5,
        dur: 8 + Math.random() * 7,
        delay: -Math.random() * 12,
        drift: `${(Math.random() - 0.5) * 40}px`,
        peak: 0.35 + Math.random() * 0.4
      })),
    []
  )
  if (reducedMotion) return null
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {embers.map((e) => (
        <span
          key={e.id}
          className="vela-ember absolute bottom-0 rounded-full"
          style={{
            left: `${e.left}%`,
            width: e.size,
            height: e.size,
            background: 'radial-gradient(circle, #ffb862, #8a5a2b 70%, transparent)',
            ['--ember-dur' as string]: `${e.dur}s`,
            ['--ember-delay' as string]: `${e.delay}s`,
            ['--ember-drift' as string]: e.drift,
            ['--ember-peak' as string]: String(e.peak)
          }}
        />
      ))}
    </div>
  )
}

/**
 * The Nightfall reality: dim, warm, ultra-low-stimulation late-night
 * browsing. Nested layer = Rooms — each workspace is a room with its own
 * dimmer. No canvas, no springs, only slow fades and candlelight tones.
 */
export function NightfallShell({
  searchInput
}: {
  readonly searchInput: RefObject<HTMLInputElement>
}): React.JSX.Element {
  const level = useWorkspaceStore((state) => state.level)
  const activeWorkspace = useWorkspaceStore((state) =>
    state.workspaces.find((ws) => ws.id === state.activeWorkspaceId)
  )

  const ascend = (): void => {
    void useTabStore.getState().goHome()
    useWorkspaceStore.getState().ascend()
  }

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-20 flex flex-col overflow-hidden p-6 pt-12 text-[#d9c6a8]"
      style={{ background: 'radial-gradient(130% 100% at 50% 108%, #241608 0%, #130d07 45%, #0b0805 100%)' }}
    >
      <Embers />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <RealityLayer
          level={level}
          onAscend={ascend}
          ascendLabel="rooms"
          accent="#8a5a2b"
          breadcrumbClassName="border border-[#8a5a2b]/40 bg-[#8a5a2b]/10 text-[#d9c6a8]/60 hover:text-[#d9c6a8]"
          overview={<Rooms />}
          nested={<Room searchInput={searchInput} workspace={activeWorkspace} />}
        />
      </div>
    </div>
  )
}

function Rooms(): React.JSX.Element {
  const workspaces = useWorkspaceStore((state) => state.workspaces)
  const assignments = useWorkspaceStore((state) => state.assignments)
  const tabs = useTabStore((state) => state.tabs)
  const enterWorkspace = useWorkspaceStore((state) => state.enterWorkspace)
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace)

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-3 pt-14" aria-label="Rooms">
      <h1 className="mb-4 text-center text-[11px] uppercase tracking-[0.3em] text-[#d9c6a8]/50">
        Rooms
      </h1>
      <div className="grid grid-cols-2 gap-4">
        {workspaces.map((workspace) => {
          const count = tabs.filter((tab) => assignments[tab.id] === workspace.id).length
          return (
            <button
              key={workspace.id}
              type="button"
              data-cursor="interactive"
              aria-label={`Enter room ${workspace.name} — ${count} tabs`}
              className="group relative flex h-32 flex-col justify-end overflow-hidden rounded-t-[40px] rounded-b-lg border border-[#8a5a2b]/25 bg-gradient-to-b from-[#1a1208] to-[#0d0a07] p-5 text-left transition-all duration-500 hover:border-[#8a5a2b]/60"
              onClick={() => enterWorkspace(workspace.id)}
            >
              {/* Doorway glow: warm light spilling from the top of the arch */}
              <span
                className="vela-flicker pointer-events-none absolute inset-x-0 top-0 h-20 opacity-60 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background:
                    'radial-gradient(80% 100% at 50% 0%, rgba(255,184,98,0.28), transparent 70%)'
                }}
                aria-hidden="true"
              />
              <span className="relative text-[15px] text-[#e8d5b5]">{workspace.name}</span>
              <span className="relative text-[11px] text-[#d9c6a8]/40">
                {count === 0 ? 'quiet' : `${count} tab${count === 1 ? '' : 's'} glowing softly`}
              </span>
            </button>
          )
        })}
        <button
          type="button"
          data-cursor="interactive"
          aria-label="New room"
          className="flex min-h-20 items-center justify-center rounded-lg border border-dashed border-[#8a5a2b]/25 text-[12px] text-[#d9c6a8]/40 transition-colors duration-500 hover:text-[#d9c6a8]"
          onClick={() => {
            const ws = createWorkspace()
            useWorkspaceStore.getState().enterWorkspace(ws.id)
          }}
        >
          + light a new room
        </button>
      </div>
    </div>
  )
}

function Room({
  searchInput,
  workspace
}: {
  readonly searchInput: RefObject<HTMLInputElement>
  readonly workspace: Workspace | undefined
}): React.JSX.Element {
  const allTabs = useTabStore((state) => state.tabs)
  const assignments = useWorkspaceStore((state) => state.assignments)
  const activeTab = useTabStore(selectActiveTab)
  const tabs = allTabs.filter((tab) => workspace && assignments[tab.id] === workspace.id)
  const [value, setValue] = useState('')
  const [warmth, setWarmth] = useState(() => loadPersisted('nightfall-warmth', 0.5))

  const go = async (): Promise<void> => {
    const intent = classify(value)
    if (intent.kind === 'rejected') return
    await useTabStore.getState().openTab(intent.url)
    setValue('')
  }

  // The dimmer warms and dims VELA's own chrome (never the page content).
  const dim = 0.75 + warmth * 0.25

  return (
    <div
      className="flex h-full min-h-0 flex-col gap-4 pt-9 transition-[filter] duration-700"
      style={{ filter: `brightness(${dim}) sepia(${warmth * 0.25})` }}
    >
      <div className="mx-auto flex w-full max-w-2xl items-center gap-4">
        <input
          ref={searchInput}
          type="text"
          role="searchbox"
          aria-label="Search the web or enter an address"
          placeholder={`somewhere quiet — ${workspace?.name ?? ''}`}
          value={value}
          spellCheck={false}
          className="w-full rounded-full border border-[#8a5a2b]/30 bg-[#1a1208]/60 px-4 py-2 text-[14px] text-[#e8d5b5] outline-none placeholder:text-[#d9c6a8]/30"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void go()
          }}
        />
        <label className="flex shrink-0 items-center gap-2 text-[10px] uppercase tracking-widest text-[#d9c6a8]/40">
          dim
          <input
            type="range"
            aria-label="Room warmth"
            min={0}
            max={1}
            step={0.05}
            value={warmth}
            className="w-24 accent-[#8a5a2b]"
            onChange={(event) => {
              const next = Number(event.target.value)
              setWarmth(next)
              savePersisted('nightfall-warmth', next)
            }}
          />
        </label>
      </div>

      <div className="flex min-h-0 flex-1 gap-4">
        <nav aria-label="Open tabs" className="w-56 shrink-0 overflow-y-auto">
          {tabs.length === 0 ? (
            <p className="text-[12px] text-[#d9c6a8]/30">the room is empty</p>
          ) : (
            tabs.map((tab) => <RoomTabRow key={tab.id} tab={tab} />)
          )}
        </nav>
        <div className="min-w-0 flex-1">
          {activeTab ? (
            <PagePane
              tab={activeTab}
              className="overflow-hidden rounded-lg border border-[#8a5a2b]/30 bg-[#141414]"
            />
          ) : (
            <div className="flex h-full items-center justify-center rounded-lg border border-[#8a5a2b]/15 text-[12px] text-[#d9c6a8]/30">
              settle in — open something gentle
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function RoomTabRow({ tab }: { readonly tab: TabSnapshot }): React.JSX.Element {
  const activateTab = useTabStore((state) => state.activateTab)
  const closeTab = useTabStore((state) => state.closeTab)
  return (
    <div
      className={`group flex items-center gap-2 rounded px-2 py-2 transition-colors duration-500 ${
        tab.isActive ? 'bg-[#8a5a2b]/15 text-[#e8d5b5]' : 'text-[#d9c6a8]/50 hover:text-[#e8d5b5]'
      }`}
    >
      <button
        type="button"
        data-cursor="interactive"
        aria-label={`Switch to ${tab.title || tab.url}`}
        className="min-w-0 flex-1 truncate text-left text-[12.5px]"
        onClick={() => void activateTab(tab.id)}
      >
        {tab.title || tab.url}
      </button>
      <button
        type="button"
        data-cursor="interactive"
        aria-label={`Close ${tab.title || tab.url}`}
        className="shrink-0 text-[#d9c6a8]/30 opacity-0 hover:text-[#e8d5b5] group-hover:opacity-100 focus-visible:opacity-100"
        onClick={() => void closeTab(tab.id)}
      >
        ✕
      </button>
    </div>
  )
}
