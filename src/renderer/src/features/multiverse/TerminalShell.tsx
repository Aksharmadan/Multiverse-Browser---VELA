import { useState, type RefObject } from 'react'
import { classify } from '@/lib/intent'
import { useTabStore, selectActiveTab } from '@/stores/tab-store'
import { useWorkspaceStore, type Workspace } from '@/stores/workspace-store'
import { PagePane } from '@/features/tabs/PagePane'
import { RealityLayer } from '@/components/RealityLayer'
import type { TabSnapshot } from '@shared/models'

/**
 * The Terminal reality on the shared RealityLayer (spec: nested realities).
 * The overview is a login shell listing sessions — one per workspace; `cd`
 * into one and the prompt takes that session's tint. `exit` (or the
 * breadcrumb) returns to the login shell. No WebGL mounts in this reality.
 */
export function TerminalShell({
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
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col overflow-hidden bg-[#020604] p-4 pt-12 font-mono text-[13px] text-vela-emerald">
      {/* CRT phosphor: scanlines + a soft screen-curvature vignette */}
      <div className="vela-crt pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ boxShadow: 'inset 0 0 160px 20px rgba(0,0,0,0.85)' }}
        aria-hidden="true"
      />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <RealityLayer
          level={level}
          onAscend={ascend}
          ascendLabel="exit — login shell"
          accent={activeWorkspace?.color ?? '#34d399'}
          breadcrumbClassName="border border-vela-emerald/25 text-vela-emerald/60 hover:text-vela-emerald"
          overview={<SessionList />}
          nested={<Session searchInput={searchInput} workspace={activeWorkspace} />}
        />
      </div>
    </div>
  )
}

/** The login shell: every workspace is a session you can cd into. */
function SessionList(): React.JSX.Element {
  const workspaces = useWorkspaceStore((state) => state.workspaces)
  const tabs = useTabStore((state) => state.tabs)
  const assignments = useWorkspaceStore((state) => state.assignments)
  const enterWorkspace = useWorkspaceStore((state) => state.enterWorkspace)
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace)

  return (
    <div className="flex h-full flex-col gap-4 pt-2" aria-label="Sessions — login shell">
      <pre className="text-vela-emerald/60 leading-relaxed">{`VELA / LOGIN SHELL
${workspaces.length} session${workspaces.length === 1 ? '' : 's'} available — cd into one:`}</pre>
      <ul className="flex flex-col gap-1">
        {workspaces.map((workspace, index) => {
          const count = tabs.filter((tab) => assignments[tab.id] === workspace.id).length
          return (
            <li key={workspace.id}>
              <button
                type="button"
                data-cursor="interactive"
                aria-label={`cd into ${workspace.name} — ${count} tabs`}
                className="group flex w-full items-baseline gap-3 border border-transparent px-3 py-2 text-left hover:border-vela-emerald/25 hover:bg-vela-emerald/[0.04]"
                onClick={() => enterWorkspace(workspace.id)}
              >
                <span className="text-vela-emerald/35">[{index}]</span>
                <span style={{ color: workspace.color }}>{workspace.name.toLowerCase()}</span>
                <span className="text-vela-emerald/40">
                  — {count} tab{count === 1 ? '' : 's'}
                </span>
                <span className="ml-auto opacity-0 group-hover:opacity-100">cd ⏎</span>
              </button>
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        data-cursor="interactive"
        aria-label="New session"
        className="self-start border border-vela-emerald/25 px-3 py-1.5 text-vela-emerald/60 hover:text-vela-emerald"
        onClick={() => {
          const workspace = createWorkspace()
          useWorkspaceStore.getState().enterWorkspace(workspace.id)
        }}
      >
        + new session
      </button>
    </div>
  )
}

function Session({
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

  // Per-session phosphor tint: one composited hue-rotate on the whole shell.
  const tint = workspace ? hueDeltaFromEmerald(workspace.color) : 0

  return (
    <div
      className="flex h-full min-h-0 flex-col gap-3 pt-9"
      style={tint !== 0 ? { filter: `hue-rotate(${tint}deg)` } : undefined}
    >
      <CommandLine searchInput={searchInput} activeTab={activeTab} sessionName={workspace?.name ?? 'void'} />

      <div className="flex min-h-0 flex-1 gap-3">
        <nav aria-label="Open tabs" className="flex w-72 shrink-0 flex-col gap-0.5 overflow-y-auto">
          <span className="mb-1 text-[11px] uppercase tracking-[0.2em] text-vela-emerald/50">
            tabs — {tabs.length}
          </span>
          {tabs.length === 0 ? (
            <span className="text-vela-emerald/40">∅ no open tabs</span>
          ) : (
            tabs.map((tab, index) => <TerminalTabRow key={tab.id} tab={tab} index={index} />)
          )}
        </nav>

        <div className="min-w-0 flex-1">
          {activeTab ? (
            <TerminalContent tab={activeTab} />
          ) : (
            <div className="flex h-full items-center justify-center border border-vela-emerald/20 text-vela-emerald/40">
              <pre className="text-center leading-relaxed">{`session: ${workspace?.name.toLowerCase() ?? 'void'}
type a url or query above · \`exit\` for login shell`}</pre>
            </div>
          )}
        </div>
      </div>

      <footer className="flex gap-5 text-[11px] text-vela-emerald/40">
        <span>exit → login shell</span>
        <span>⌘K console</span>
        <span>⌘W close tab</span>
        <span>⌃Tab cycle</span>
        <span>⌘⇧M multiverse</span>
      </footer>
    </div>
  )
}

function CommandLine({
  searchInput,
  activeTab,
  sessionName
}: {
  readonly searchInput: RefObject<HTMLInputElement>
  readonly activeTab: TabSnapshot | undefined
  readonly sessionName: string
}): React.JSX.Element {
  const [value, setValue] = useState('')

  const run = async (): Promise<void> => {
    const command = value.trim().toLowerCase()
    if (command === 'exit' || command === 'sessions' || command === 'ls') {
      void useTabStore.getState().goHome()
      useWorkspaceStore.getState().ascend()
      setValue('')
      return
    }
    const intent = classify(value)
    if (intent.kind === 'rejected') return
    await useTabStore.getState().openTab(intent.url)
    setValue('')
  }

  return (
    <div className="flex items-center gap-2 border border-vela-emerald/25 bg-vela-emerald/[0.03] px-3 py-2">
      <span aria-hidden="true" className="shrink-0 text-vela-emerald/60">
        vela<span className="text-vela-emerald/30">@{sessionName.toLowerCase()}</span>
        {activeTab ? <span className="text-vela-emerald/30">:{hostOf(activeTab.url)}</span> : null} ❯
      </span>
      {value.length === 0 ? (
        <span className="vela-blink -ml-1 text-vela-emerald" aria-hidden="true">
          ▊
        </span>
      ) : null}
      <input
        ref={searchInput}
        type="text"
        role="searchbox"
        aria-label="Command line — enter a URL or search"
        value={value}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        placeholder="url, query, or `exit`…"
        className="w-full bg-transparent text-vela-emerald caret-vela-emerald outline-none placeholder:text-vela-emerald/25"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') void run()
        }}
      />
    </div>
  )
}

function TerminalTabRow({
  tab,
  index
}: {
  readonly tab: TabSnapshot
  readonly index: number
}): React.JSX.Element {
  const activateTab = useTabStore((state) => state.activateTab)
  const closeTab = useTabStore((state) => state.closeTab)
  return (
    <div
      className={`group flex items-center gap-2 px-2 py-1 ${
        tab.isActive ? 'bg-vela-emerald/10 text-vela-emerald' : 'text-vela-emerald/55 hover:text-vela-emerald'
      }`}
    >
      <button
        type="button"
        data-cursor="interactive"
        aria-label={`Switch to ${tab.title || tab.url}`}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={() => void activateTab(tab.id)}
      >
        <span className="shrink-0 text-vela-emerald/35">[{index + 1}]</span>
        <span className="truncate">{tab.title || tab.url}</span>
        {tab.isLoading ? <span className="shrink-0 animate-pulse">…</span> : null}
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

function TerminalContent({ tab }: { readonly tab: TabSnapshot }): React.JSX.Element {
  return (
    <div className="flex h-full min-h-0 flex-col border border-vela-emerald/25">
      <div className="flex items-center justify-between border-b border-vela-emerald/25 px-3 py-1.5 text-[11px] text-vela-emerald/60">
        <span className="truncate">{tab.url}</span>
        <span className="shrink-0 pl-3">{tab.isLoading ? 'loading…' : 'ok'}</span>
      </div>
      <PagePane tab={tab} className="bg-vela-graphite" />
    </div>
  )
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return 'void'
  }
}

/** Map a workspace accent to a hue-rotation away from the emerald baseline. */
function hueDeltaFromEmerald(color: string): number {
  const hues: Record<string, number> = {
    '#a5d8ff': 205,
    '#3b82f6': 217,
    '#a78bfa': 258,
    '#34d399': 160,
    '#fda4af': 350,
    '#fbbf24': 45
  }
  const hue = hues[color.toLowerCase()]
  return hue === undefined ? 0 : hue - 160
}
