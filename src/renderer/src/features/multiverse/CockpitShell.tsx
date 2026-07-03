import { useEffect, useState, type RefObject } from 'react'
import { classify } from '@/lib/intent'
import type { TabSnapshot } from '@shared/models'
import { useTabStore, selectActiveTab } from '@/stores/tab-store'
import { useWorkspaceStore, type Workspace } from '@/stores/workspace-store'
import { useDownloadStore, selectActiveDownloadCount } from '@/stores/download-store'
import { useHistoryStore } from '@/stores/history-store'
import { RealityLayer } from '@/components/RealityLayer'
import { PagePane } from '@/features/tabs/PagePane'
import { Dial, Sparkline, RadarEmpty, useActivitySeries } from './hud'

const AMBER = '#fbbf24'
const CYAN = '#67e8f9'

/**
 * The Cockpit reality: a real data-dense flight deck. Live circular dials, a
 * tab-activity sparkline, a horizon-line backdrop with scanlines, and a
 * radar-sweep for the empty state. Nested layer = Flight Profiles.
 */
export function CockpitShell({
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
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col overflow-hidden bg-[#080b0f] p-4 pt-12 text-vela-white">
      {/* Flight-deck backdrop: a horizon glow below, scanlines throughout */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 60% at 50% 118%, rgba(251,191,36,0.10) 0%, rgba(103,232,249,0.05) 30%, transparent 60%)'
        }}
        aria-hidden="true"
      />
      <div className="vela-scanlines pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <RealityLayer
          level={level}
          onAscend={ascend}
          ascendLabel="flight profiles"
          accent={activeWorkspace?.color ?? AMBER}
          breadcrumbClassName="border border-vela-amber/30 bg-vela-amber/5 text-vela-amber/70 hover:text-vela-amber"
          overview={<FlightProfiles />}
          nested={<Deck searchInput={searchInput} workspace={activeWorkspace} />}
        />
      </div>
    </div>
  )
}

function useClock(): string {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function HudReadout({ label, value, accent }: { readonly label: string; readonly value: string; readonly accent?: string }): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-1 rounded-sm border border-vela-white/10 bg-vela-white/[0.02] px-3 py-1.5">
      <span className="font-mono text-[13px] tabular-nums" style={{ color: accent ?? 'rgba(244,244,246,0.9)' }}>
        {value}
      </span>
      <span className="text-[8px] uppercase tracking-[0.16em] text-vela-mist/60">{label}</span>
    </div>
  )
}

function HudBar({ tabs, loading, downloads }: { readonly tabs: number; readonly loading: number; readonly downloads: number }): React.JSX.Element {
  const series = useActivitySeries(tabs)
  const clock = useClock()
  return (
    <div className="flex items-center gap-3 rounded-sm border border-vela-white/10 bg-vela-white/[0.02] px-4 py-2">
      <Dial label="tabs" value={tabs} max={Math.max(8, tabs)} accent={AMBER} />
      <Dial label="loading" value={loading} max={Math.max(2, tabs)} accent={CYAN} />
      <Dial label="downloads" value={downloads} max={Math.max(2, downloads)} accent={AMBER} />
      <div className="mx-1 h-10 w-px bg-vela-white/10" aria-hidden="true" />
      <div className="flex min-w-32 flex-1 flex-col gap-0.5">
        <span className="text-[8px] uppercase tracking-[0.16em] text-vela-mist/50">tab activity</span>
        <Sparkline data={series} accent={CYAN} />
      </div>
      <HudReadout label="mission time" value={clock} accent="rgba(103,232,249,0.9)" />
    </div>
  )
}

function FlightProfiles(): React.JSX.Element {
  const workspaces = useWorkspaceStore((state) => state.workspaces)
  const assignments = useWorkspaceStore((state) => state.assignments)
  const tabs = useTabStore((state) => state.tabs)
  const enterWorkspace = useWorkspaceStore((state) => state.enterWorkspace)
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace)
  const downloads = useDownloadStore(selectActiveDownloadCount)

  return (
    <div className="flex h-full flex-col gap-4 pt-3" aria-label="Flight profiles">
      <div className="flex items-center justify-between gap-4">
        <h1 className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.25em] text-vela-mist">
          Flight profiles
        </h1>
        <HudBar tabs={tabs.length} loading={tabs.filter((t) => t.isLoading).length} downloads={downloads} />
      </div>

      <div className="grid grid-cols-3 gap-3">
        {workspaces.map((workspace) => {
          const wsTabs = tabs.filter((tab) => assignments[tab.id] === workspace.id)
          return (
            <button
              key={workspace.id}
              type="button"
              data-cursor="interactive"
              aria-label={`Engage profile ${workspace.name} — ${wsTabs.length} tabs`}
              className="group relative flex flex-col gap-2 overflow-hidden rounded-sm border border-vela-white/10 bg-vela-white/[0.02] p-4 text-left transition-colors hover:border-vela-amber/40"
              onClick={() => enterWorkspace(workspace.id)}
            >
              <span
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8 opacity-40"
                style={{ background: `linear-gradient(0deg, ${workspace.color}22, transparent)` }}
                aria-hidden="true"
              />
              <span className="flex w-full items-baseline justify-between gap-3">
                <span className="truncate text-[14px] font-medium" style={{ color: workspace.color }}>
                  {workspace.name}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-vela-mist">{wsTabs.length} tabs</span>
              </span>
              <span className="font-mono text-[10px] text-vela-mist/60">
                last active {new Date(workspace.lastActiveAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="relative flex flex-col gap-0.5">
                {wsTabs.length === 0 ? (
                  <span className="font-mono text-[10px] text-vela-mist/40">standby — no contacts</span>
                ) : (
                  wsTabs.slice(0, 3).map((tab) => (
                    <span key={tab.id} className="truncate font-mono text-[10px] text-vela-white/50">
                      ▸ {tab.title || tab.url}
                    </span>
                  ))
                )}
              </span>
            </button>
          )
        })}
        <button
          type="button"
          data-cursor="interactive"
          aria-label="New profile"
          className="flex min-h-24 items-center justify-center rounded-sm border border-dashed border-vela-white/15 text-[12px] text-vela-mist hover:border-vela-amber/40 hover:text-vela-amber"
          onClick={() => {
            const ws = createWorkspace()
            useWorkspaceStore.getState().enterWorkspace(ws.id)
          }}
        >
          + new profile
        </button>
      </div>
    </div>
  )
}

function Deck({
  searchInput,
  workspace
}: {
  readonly searchInput: RefObject<HTMLInputElement>
  readonly workspace: Workspace | undefined
}): React.JSX.Element {
  const allTabs = useTabStore((state) => state.tabs)
  const assignments = useWorkspaceStore((state) => state.assignments)
  const activeTab = useTabStore(selectActiveTab)
  const downloads = useDownloadStore(selectActiveDownloadCount)
  const tabs = allTabs.filter((tab) => workspace && assignments[tab.id] === workspace.id)
  const [value, setValue] = useState('')

  const go = async (): Promise<void> => {
    const intent = classify(value)
    if (intent.kind === 'rejected') return
    await useTabStore.getState().openTab(intent.url)
    setValue('')
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 pt-9">
      <div className="flex items-stretch gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-sm border border-vela-white/12 bg-vela-white/[0.03] px-3">
          <span className="font-mono text-[11px] text-vela-amber/70" aria-hidden="true">
            {workspace?.name.toUpperCase() ?? 'DECK'} ▸
          </span>
          <input
            ref={searchInput}
            type="text"
            role="searchbox"
            aria-label="Search the web or enter an address"
            placeholder="destination…"
            value={value}
            spellCheck={false}
            className="w-full bg-transparent py-2 font-mono text-[13px] text-vela-white outline-none placeholder:text-vela-mist/40"
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void go()
            }}
          />
        </div>
        <HudBar tabs={tabs.length} loading={tabs.filter((t) => t.isLoading).length} downloads={downloads} />
      </div>

      <div className="flex min-h-0 flex-1 gap-3">
        <nav aria-label="Open tabs" className="flex w-72 shrink-0 flex-col overflow-y-auto rounded-sm border border-vela-white/10">
          {tabs.length === 0 ? (
            <p className="p-3 font-mono text-[11px] text-vela-mist/50">no contacts on scope</p>
          ) : (
            tabs.map((tab, index) => <DeckRow key={tab.id} tab={tab} index={index} />)
          )}
        </nav>
        <div className="min-w-0 flex-1 rounded-sm border border-vela-white/10">
          {activeTab ? (
            <PagePane tab={activeTab} className="bg-vela-graphite" />
          ) : (
            <RadarEmpty label="scanning — select a contact or enter a destination" />
          )}
        </div>
      </div>
    </div>
  )
}

function DeckRow({ tab, index }: { readonly tab: TabSnapshot; readonly index: number }): React.JSX.Element {
  const activateTab = useTabStore((state) => state.activateTab)
  const closeTab = useTabStore((state) => state.closeTab)
  return (
    <div
      className={`group flex items-center gap-2 border-b border-vela-white/[0.06] px-2 py-1.5 ${
        tab.isActive ? 'bg-vela-amber/10 text-vela-white' : 'text-vela-white/60 hover:text-vela-white'
      }`}
    >
      <button
        type="button"
        data-cursor="interactive"
        aria-label={`Switch to ${tab.title || tab.url}`}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={() => void activateTab(tab.id)}
      >
        <span className="shrink-0 font-mono text-[10px] text-vela-amber/50">
          {String(index + 1).padStart(2, '0')}
        </span>
        <span className="truncate text-[12px]">{tab.title || tab.url}</span>
        {tab.isLoading ? <span className="shrink-0 animate-pulse text-vela-amber">●</span> : null}
      </button>
      <button
        type="button"
        data-cursor="interactive"
        aria-label={`Close ${tab.title || tab.url}`}
        className="shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        onClick={() => void closeTab(tab.id)}
      >
        ✕
      </button>
    </div>
  )
}
