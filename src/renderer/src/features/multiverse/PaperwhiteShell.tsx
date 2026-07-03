import { useState, type RefObject } from 'react'
import { classify } from '@/lib/intent'
import type { TabSnapshot } from '@shared/models'
import { useTabStore, selectActiveTab } from '@/stores/tab-store'
import { useWorkspaceStore, type Workspace } from '@/stores/workspace-store'
import { RealityLayer } from '@/components/RealityLayer'
import { PagePane } from '@/features/tabs/PagePane'

/**
 * The Paperwhite reality: near-blank, high-contrast, typography-first.
 * This reality proves VELA can also just get out of the way — no particles,
 * no glow, motion near zero. Nested layer = Threads: each workspace is a
 * clean reading session.
 */
export function PaperwhiteShell({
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
      className="pointer-events-auto absolute inset-0 z-20 flex flex-col p-6 pt-12 text-[#1a1a21]"
      style={{ background: 'radial-gradient(120% 90% at 50% 0%, #f7f5ef 0%, #ece8de 68%, #e4dfd2 100%)' }}
    >
      <div className="vela-paper-grain pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <RealityLayer
          level={level}
          onAscend={ascend}
          ascendLabel="threads"
          accent="#1a1a21"
          breadcrumbClassName="border border-black/15 bg-white/70 text-black/60 hover:text-black"
          overview={<Threads />}
          nested={<ReadingSurface searchInput={searchInput} workspace={activeWorkspace} />}
        />
      </div>
    </div>
  )
}

/** The overview: every workspace is a thread — a clean document row. */
function Threads(): React.JSX.Element {
  const workspaces = useWorkspaceStore((state) => state.workspaces)
  const assignments = useWorkspaceStore((state) => state.assignments)
  const tabs = useTabStore((state) => state.tabs)
  const enterWorkspace = useWorkspaceStore((state) => state.enterWorkspace)
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace)

  return (
    <div className="mx-auto flex h-full w-full max-w-xl flex-col gap-2 pt-16" aria-label="Threads">
      <h1
        className="mb-6 text-2xl font-semibold tracking-tight"
        style={{ textShadow: '0 1px 0 rgba(255,255,255,0.7)' }}
      >
        Threads
      </h1>
      {workspaces.map((workspace) => {
        const count = tabs.filter((tab) => assignments[tab.id] === workspace.id).length
        return (
          <button
            key={workspace.id}
            type="button"
            data-cursor="interactive"
            aria-label={`Open thread ${workspace.name} — ${count} pages`}
            className="flex items-baseline justify-between border-b border-black/10 px-1 py-4 text-left hover:bg-black/[0.03]"
            onClick={() => enterWorkspace(workspace.id)}
          >
            <span className="text-[17px]">{workspace.name}</span>
            <span className="text-[12px] text-black/45">
              {count} page{count === 1 ? '' : 's'}
            </span>
          </button>
        )
      })}
      <button
        type="button"
        data-cursor="interactive"
        aria-label="New thread"
        className="mt-6 self-start text-[13px] text-black/50 underline underline-offset-4 hover:text-black"
        onClick={() => {
          const ws = createWorkspace()
          useWorkspaceStore.getState().enterWorkspace(ws.id)
        }}
      >
        + new thread
      </button>
    </div>
  )
}

function ReadingSurface({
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

  const go = async (): Promise<void> => {
    const intent = classify(value)
    if (intent.kind === 'rejected') return
    await useTabStore.getState().openTab(intent.url)
    setValue('')
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 pt-9">
      <div className="mx-auto w-full max-w-xl">
        <input
          ref={searchInput}
          type="text"
          role="searchbox"
          aria-label="Search the web or enter an address"
          placeholder={`Search or go — ${workspace?.name ?? ''}`}
          value={value}
          spellCheck={false}
          className="w-full border-b border-black/20 bg-transparent py-2 text-[15px] outline-none placeholder:text-black/35 focus:border-black/50"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void go()
          }}
        />
      </div>

      <div className="flex min-h-0 flex-1 gap-6">
        <nav aria-label="Pages" className="w-56 shrink-0 overflow-y-auto pt-1">
          {tabs.length === 0 ? (
            <p className="text-[12px] text-black/40">A blank page. Begin.</p>
          ) : (
            tabs.map((tab) => <PaperTabRow key={tab.id} tab={tab} />)
          )}
        </nav>
        <div className="min-w-0 flex-1">
          {activeTab ? (
            <PagePane
              tab={activeTab}
              className="border border-black/15 bg-white shadow-[0_2px_18px_rgba(0,0,0,0.08)]"
            />
          ) : (
            <div
              className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-sm border border-black/10 bg-white/40 text-black/35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(180deg, transparent 0px, transparent 31px, rgba(26,26,33,0.06) 31px, rgba(26,26,33,0.06) 32px)'
              }}
            >
              <span className="h-2 w-2 rounded-full bg-black/20" aria-hidden="true" />
              <p className="mt-4 text-[13px] italic">a blank page, waiting for a first line</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function PaperTabRow({ tab }: { readonly tab: TabSnapshot }): React.JSX.Element {
  const activateTab = useTabStore((state) => state.activateTab)
  const closeTab = useTabStore((state) => state.closeTab)
  return (
    <div
      className={`group flex items-center gap-2 border-b border-black/[0.07] py-2 ${
        tab.isActive ? 'text-black' : 'text-black/55 hover:text-black'
      }`}
    >
      <button
        type="button"
        data-cursor="interactive"
        aria-label={`Read ${tab.title || tab.url}`}
        className="min-w-0 flex-1 truncate text-left text-[13px]"
        onClick={() => void activateTab(tab.id)}
      >
        {tab.title || tab.url}
      </button>
      <button
        type="button"
        data-cursor="interactive"
        aria-label={`Close ${tab.title || tab.url}`}
        className="shrink-0 text-black/30 opacity-0 hover:text-black group-hover:opacity-100 focus-visible:opacity-100"
        onClick={() => void closeTab(tab.id)}
      >
        ✕
      </button>
    </div>
  )
}
