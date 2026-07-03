import { useState } from 'react'
import { motion } from 'framer-motion'
import { springs } from '@/design/motion'
import { loadPersisted, savePersisted } from '@/lib/persist'
import { useUiStore, type PanelId } from '@/stores/ui-store'
import { useTabStore } from '@/stores/tab-store'
import { useHistoryStore } from '@/stores/history-store'
import { useBookmarkStore } from '@/stores/bookmark-store'
import { useDownloadStore } from '@/stores/download-store'
import { useSettingsStore, searchEngines, type SearchEngineId } from '@/stores/settings-store'

const titles: Record<PanelId, string> = {
  ai: 'Intelligence',
  bookmarks: 'Bookmarks',
  downloads: 'Downloads',
  history: 'History',
  notes: 'Notes',
  settings: 'Control Room'
}

/**
 * The surface each sidebar item opens. It participates in the flex layout —
 * opening it *shrinks* the content region, so the live WebContentsView
 * (which always composites above the DOM) can never cover it (doc 07).
 */
export function SidePanel({ panel }: { readonly panel: PanelId }): React.JSX.Element {
  const closePanel = useUiStore((state) => state.closePanel)
  const reducedMotion = useUiStore((state) => state.reducedMotion)

  return (
    <motion.section
      aria-label={titles[panel]}
      className="material-glass pointer-events-auto flex w-80 shrink-0 flex-col overflow-hidden rounded-[var(--radius-panel)]"
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -16, filter: 'blur(8px)' }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0, filter: 'blur(0px)' }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -12, filter: 'blur(6px)' }}
      transition={springs.glide}
    >
      <header className="flex items-center justify-between px-4 pb-2 pt-3.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-vela-mist">
          {titles[panel]}
        </h2>
        <button
          type="button"
          aria-label="Close panel"
          data-cursor="interactive"
          className="flex h-7 w-7 items-center justify-center rounded-full text-vela-mist hover:text-vela-white"
          onClick={closePanel}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="M1 1l8 8M9 1L1 9" />
          </svg>
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {panel === 'history' ? <HistoryPanel /> : null}
        {panel === 'bookmarks' ? <BookmarksPanel /> : null}
        {panel === 'downloads' ? <DownloadsPanel /> : null}
        {panel === 'notes' ? <NotesPanel /> : null}
        {panel === 'ai' ? <IntelligencePanel /> : null}
        {panel === 'settings' ? <SettingsPanel /> : null}
      </div>
    </motion.section>
  )
}

function RowButton({
  title,
  subtitle,
  onClick,
  trailing
}: {
  readonly title: string
  readonly subtitle: string
  readonly onClick: () => void
  readonly trailing?: string
}): React.JSX.Element {
  return (
    <button
      type="button"
      data-cursor="interactive"
      className="flex w-full flex-col gap-0.5 rounded-[var(--radius-control)] px-2.5 py-2 text-left hover:bg-vela-charcoal/60"
      onClick={onClick}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[13px] text-vela-white/90">{title}</span>
        {trailing !== undefined ? (
          <span className="shrink-0 font-mono text-[10px] text-vela-mist/70">{trailing}</span>
        ) : null}
      </span>
      <span className="truncate font-mono text-[10.5px] text-vela-mist/70">{subtitle}</span>
    </button>
  )
}

function EmptyState({ children }: { readonly children: string }): React.JSX.Element {
  return <p className="px-3 py-6 text-center text-xs text-vela-mist/60">{children}</p>
}

function HistoryPanel(): React.JSX.Element {
  const allEntries = useHistoryStore((state) => state.entries)
  const clear = useHistoryStore((state) => state.clear)
  const openTab = useTabStore((state) => state.openTab)
  const [filter, setFilter] = useState('')

  if (allEntries.length === 0) return <EmptyState>Nowhere yet. Go somewhere.</EmptyState>

  const q = filter.trim().toLowerCase()
  const entries =
    q === ''
      ? allEntries
      : allEntries.filter(
          (entry) =>
            entry.title.toLowerCase().includes(q) || entry.url.toLowerCase().includes(q)
        )

  return (
    <div className="flex flex-col gap-0.5">
      <input
        type="text"
        aria-label="Search history"
        placeholder="Search your trail…"
        value={filter}
        spellCheck={false}
        className="mx-1 mb-2 rounded-[var(--radius-control)] border border-vela-mist/15 bg-transparent px-2.5 py-1.5 text-[12px] text-vela-white outline-none placeholder:text-vela-mist/50 focus:border-vela-ice/40"
        onChange={(event) => setFilter(event.target.value)}
      />
      {entries.length === 0 ? <EmptyState>No trace of that here.</EmptyState> : null}
      {entries.map((entry) => (
        <RowButton
          key={`${entry.url}-${entry.visitedAt}`}
          title={entry.title || entry.url}
          subtitle={entry.url}
          trailing={timeAgo(entry.visitedAt)}
          onClick={() => void openTab(entry.url)}
        />
      ))}
      <button
        type="button"
        data-cursor="interactive"
        className="mt-2 self-center rounded-full border border-vela-mist/20 px-3 py-1 text-[11px] text-vela-mist hover:text-vela-rose"
        onClick={clear}
      >
        clear history
      </button>
    </div>
  )
}

function BookmarksPanel(): React.JSX.Element {
  const items = useBookmarkStore((state) => state.items)
  const remove = useBookmarkStore((state) => state.remove)
  const openTab = useTabStore((state) => state.openTab)

  if (items.length === 0) {
    return <EmptyState>Nothing saved. The ☆ in the page bar keeps what matters.</EmptyState>
  }
  return (
    <div className="flex flex-col gap-0.5">
      {items.map((item) => (
        <div key={item.url} className="group relative">
          <RowButton
            title={item.title || item.url}
            subtitle={item.url}
            onClick={() => void openTab(item.url)}
          />
          <button
            type="button"
            aria-label={`Remove bookmark ${item.title || item.url}`}
            data-cursor="interactive"
            className="absolute right-2 top-2 text-vela-mist/50 opacity-0 hover:text-vela-rose group-hover:opacity-100 focus-visible:opacity-100"
            onClick={() => remove(item.url)}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M1 1l8 8M9 1L1 9" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}

function DownloadsPanel(): React.JSX.Element {
  const downloads = useDownloadStore((state) => state.downloads)

  if (downloads.length === 0) return <EmptyState>The vault is empty.</EmptyState>
  return (
    <div className="flex flex-col gap-1">
      {downloads.map((download) => {
        const progress =
          download.totalBytes > 0 ? download.receivedBytes / download.totalBytes : 0
        return (
          <button
            key={download.id}
            type="button"
            data-cursor="interactive"
            aria-label={`Reveal ${download.filename} in Finder`}
            className="flex w-full flex-col gap-1 rounded-[var(--radius-control)] px-2.5 py-2 text-left hover:bg-vela-charcoal/60"
            onClick={() => void window.vela.downloads.reveal(download.id)}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[13px] text-vela-white/90">{download.filename}</span>
              <span
                className={`shrink-0 font-mono text-[10px] ${
                  download.state === 'completed'
                    ? 'text-vela-emerald'
                    : download.state === 'progressing'
                      ? 'text-vela-amber'
                      : 'text-vela-rose'
                }`}
              >
                {download.state === 'progressing'
                  ? `${Math.round(progress * 100)}%`
                  : download.state}
              </span>
            </span>
            {download.state === 'progressing' ? (
              <span className="h-0.5 w-full overflow-hidden rounded-full bg-vela-charcoal">
                <span
                  className="block h-full rounded-full bg-vela-amber transition-[width]"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

function NotesPanel(): React.JSX.Element {
  const [value, setValue] = useState(() => loadPersisted('notes', ''))
  return (
    <textarea
      aria-label="Notes"
      value={value}
      placeholder="Holographic cards arrive in M3. Until then — a quiet page that remembers."
      className="h-full min-h-64 w-full resize-none bg-transparent px-2.5 py-1 text-[13px] leading-relaxed text-vela-white/90 outline-none placeholder:text-vela-mist/50"
      onChange={(event) => {
        setValue(event.target.value)
        savePersisted('notes', event.target.value)
      }}
    />
  )
}

function IntelligencePanel(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 px-2.5 py-2 text-[12.5px] leading-relaxed text-vela-mist">
      <p>
        The Intelligence Core comes online in Milestone 2 — summarize, translate, and explain any
        page, streamed through the orb.
      </p>
      <p className="text-vela-mist/60">
        Sensitive pages will route to an on-device model. The orb's color always tells you which
        brain is thinking.
      </p>
    </div>
  )
}

function SettingsPanel(): React.JSX.Element {
  const searchEngine = useSettingsStore((state) => state.searchEngine)
  const setSearchEngine = useSettingsStore((state) => state.setSearchEngine)
  const motionPref = useSettingsStore((state) => state.motionPref)
  const setMotionPref = useSettingsStore((state) => state.setMotionPref)

  return (
    <div className="flex flex-col gap-5 px-2.5 py-2">
      <section aria-label="Search engine">
        <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-vela-mist/70">
          Search engine
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(searchEngines) as SearchEngineId[]).map((id) => (
            <SettingChoice
              key={id}
              label={searchEngines[id].name}
              selected={searchEngine === id}
              onSelect={() => setSearchEngine(id)}
            />
          ))}
        </div>
      </section>

      <section aria-label="Motion">
        <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-vela-mist/70">
          Motion
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          <SettingChoice
            label="Follow system"
            selected={motionPref === 'system'}
            onSelect={() => setMotionPref('system')}
          />
          <SettingChoice
            label="Always calm"
            selected={motionPref === 'calm'}
            onSelect={() => setMotionPref('calm')}
          />
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-vela-mist/50">
          Calm swaps every spring and particle for quiet fades — instantly, everywhere.
        </p>
      </section>

      <section aria-label="About">
        <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-vela-mist/70">
          Vela
        </h3>
        <p className="text-[10.5px] leading-relaxed text-vela-mist/50">
          Milestone 1+. Encrypted vault, tracker blocking, and profile import arrive with M2 —
          the full plan lives in docs/13.
        </p>
      </section>
    </div>
  )
}

function SettingChoice({
  label,
  selected,
  onSelect
}: {
  readonly label: string
  readonly selected: boolean
  readonly onSelect: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      data-cursor="interactive"
      aria-pressed={selected}
      className={`rounded-[var(--radius-control)] border px-2.5 py-2 text-[12px] transition-colors ${
        selected
          ? 'border-vela-electric/50 bg-vela-electric/15 text-vela-ice'
          : 'border-vela-mist/15 text-vela-mist hover:text-vela-white'
      }`}
      onClick={onSelect}
    >
      {label}
    </button>
  )
}

function timeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000)
  if (seconds < 60) return 'now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`
  return `${Math.floor(seconds / 86400)}d`
}
