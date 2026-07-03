import { useRef, type ReactNode } from 'react'
import type { TabSnapshot } from '@shared/models'
import { useContentBounds } from './useContentBounds'
import { FindBar } from './FindBar'

/**
 * The shared live-page region every reality builds on: reports its rectangle
 * to main (which composites the real WebContentsView there) and hosts the
 * find bar. The bar sits in flow ABOVE the region — the page rectangle
 * shrinks beneath it, so the always-on-top page can never cover it.
 * Realities style the frame; this owns the plumbing.
 */
export function PagePane({
  tab,
  className = '',
  children
}: {
  readonly tab: TabSnapshot
  readonly className?: string
  readonly children?: ReactNode
}): React.JSX.Element {
  const region = useRef<HTMLDivElement>(null)
  useContentBounds(region, tab.id)
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <FindBar tabId={tab.id} />
      <div
        ref={region}
        className={`min-h-0 w-full flex-1 ${className}`}
        aria-label={`Page: ${tab.title}`}
      >
        {children}
      </div>
    </div>
  )
}
