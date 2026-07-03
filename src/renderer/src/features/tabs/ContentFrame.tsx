import { motion } from 'framer-motion'
import type { TabSnapshot } from '@shared/models'
import { springs } from '@/design/motion'
import { useTabStore } from '@/stores/tab-store'
import { useBookmarkStore } from '@/stores/bookmark-store'
import { UniversalSearchBar } from '@/features/search/UniversalSearchBar'
import { GlowButton } from '@/components/GlowButton'
import { PagePane } from './PagePane'

interface ContentFrameProps {
  readonly tab: TabSnapshot
}

/**
 * The active page, framed (doc 07): a floating glass capsule for navigation —
 * detached from the window edge, matching the home surface's material language
 * — above a slightly receded pane that the real WebContentsView is composited
 * into, casting a soft shadow onto the environment behind it.
 */
export function ContentFrame({ tab }: ContentFrameProps): React.JSX.Element {
  const goHome = useTabStore((state) => state.goHome)
  const isBookmarked = useBookmarkStore((state) => state.isBookmarked(tab.url))
  const toggleBookmark = useBookmarkStore((state) => state.toggle)

  return (
    <motion.div
      className="pointer-events-auto flex h-full min-h-0 flex-col"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={springs.glide}
    >
      <div className="mb-3 flex justify-center">
        <div
          className="material-glass flex w-full max-w-[860px] items-center gap-0.5 rounded-full py-1 pl-2 pr-1.5"
          role="toolbar"
          aria-label="Page navigation"
        >
          <GlowButton label="Home" onClick={() => void goHome()} className="!min-h-8 !min-w-8">
            <NavIcon d="M4 11l8-7 8 7M6 9.5V20h12V9.5" />
          </GlowButton>
          <GlowButton
            label="Back"
            onClick={() => void window.vela.tabs.goBack(tab.id)}
            className="!min-h-8 !min-w-8"
          >
            <NavIcon d="M14 5l-6 7 6 7" />
          </GlowButton>
          <GlowButton
            label="Forward"
            onClick={() => void window.vela.tabs.goForward(tab.id)}
            className="!min-h-8 !min-w-8"
          >
            <NavIcon d="M10 5l6 7-6 7" />
          </GlowButton>
          <GlowButton
            label="Reload"
            onClick={() => void window.vela.tabs.reload(tab.id)}
            className="!min-h-8 !min-w-8"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M20 12a8 8 0 1 1-2.34-5.66" />
              <path d="M20 4v5h-5" />
            </svg>
          </GlowButton>
          <div className="mx-1.5 min-w-0 flex-1">
            <UniversalSearchBar compact tabId={tab.id} initialValue={tab.url} key={tab.url} />
          </div>
          <GlowButton
            label={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
            onClick={() => toggleBookmark(tab.url, tab.title, tab.faviconUrl)}
            className="!min-h-8 !min-w-8"
            accent={isBookmarked}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={isBookmarked ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 3h12v18l-6-4-6 4z" />
            </svg>
          </GlowButton>
        </div>
      </div>

      <div
        className="relative min-h-0 flex-1 rounded-[var(--radius-panel)]"
        style={{
          boxShadow: '0 24px 80px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(244, 244, 246, 0.07)',
          transform: 'translateZ(0)'
        }}
      >
        <PagePane
          tab={tab}
          className="relative overflow-hidden rounded-[var(--radius-panel)] bg-vela-graphite"
        >
          {/* The real WebContentsView is composited into this exact rectangle. */}
          {tab.isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-vela-mist">
              <motion.span
                animate={{ opacity: [0.3, 0.9, 0.3] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              >
                materializing…
              </motion.span>
            </div>
          ) : null}
        </PagePane>
      </div>
    </motion.div>
  )
}

function NavIcon({ d }: { readonly d: string }): React.JSX.Element {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
