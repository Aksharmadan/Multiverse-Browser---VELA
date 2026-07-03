import { forwardRef, useState } from 'react'
import { motion } from 'framer-motion'
import { classify } from '@/lib/intent'
import { springs } from '@/design/motion'
import { useTabStore } from '@/stores/tab-store'
import { useUiStore } from '@/stores/ui-store'

interface UniversalSearchBarProps {
  /** Compact mode renders as the URL pill inside tab chrome. */
  readonly compact?: boolean
  readonly initialValue?: string
  readonly tabId?: string
}

/**
 * One search box that controls everything (spec: Search Experience).
 * M1 scope: URL / web-search classification with live intent hint; the full
 * multi-source federation arrives with the Neural Console data providers.
 */
export const UniversalSearchBar = forwardRef<HTMLInputElement, UniversalSearchBarProps>(
  function UniversalSearchBar({ compact = false, initialValue = '', tabId }, ref) {
    const [value, setValue] = useState(initialValue)
    const [focused, setFocused] = useState(false)
    const reducedMotion = useUiStore((state) => state.reducedMotion)
    const submitInput = useTabStore((state) => state.submitInput)

    const intent = value.trim().length > 0 ? classify(value) : null

    const submit = async (): Promise<void> => {
      const trimmed = value.trim()
      if (trimmed.length === 0) return
      if (tabId !== undefined && intent && intent.kind !== 'rejected') {
        await window.vela.tabs.navigate(tabId, intent.url)
      } else {
        await submitInput(trimmed)
      }
      if (!compact) setValue('')
    }

    return (
      <motion.div
        className={`material-glass vela-no-drag relative flex items-center rounded-full ${
          compact ? 'h-9 px-4' : 'h-14 px-6'
        } ${!compact && !focused && !reducedMotion ? 'vela-breathing' : ''}`}
        animate={
          reducedMotion
            ? undefined
            : {
                y: focused && !compact ? -3 : 0,
                scale: focused && !compact ? 1.015 : 1,
                boxShadow: focused
                  ? 'var(--shadow-l3), 0 0 64px 8px rgba(165, 216, 255, 0.14)'
                  : 'var(--shadow-l2), 0 0 24px 0 rgba(165, 216, 255, 0.05)'
              }
        }
        transition={springs.glide}
      >
        {focused && !compact && !reducedMotion ? (
          <span className="vela-shimmer-line" aria-hidden="true" />
        ) : null}
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="mr-3 shrink-0 text-vela-mist"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={ref}
          type="text"
          role="searchbox"
          aria-label="Search the web or enter an address"
          placeholder={compact ? '' : 'Search the web, or go anywhere…'}
          value={value}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          className={`w-full bg-transparent font-mono outline-none placeholder:font-sans placeholder:text-vela-mist ${
            compact ? 'text-xs text-vela-mist focus:text-vela-white' : 'text-[15px] text-vela-white'
          }`}
          onChange={(event) => setValue(event.target.value)}
          onFocus={(event) => {
            setFocused(true)
            event.target.select()
          }}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void submit()
            if (event.key === 'Escape') event.currentTarget.blur()
          }}
        />
        {intent && focused && !compact ? (
          <motion.span
            className="ml-3 shrink-0 rounded-full border border-vela-mist/20 px-2.5 py-0.5 text-[11px] text-vela-mist"
            initial={{ opacity: 0, x: 4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={springs.snap}
          >
            {intent.kind === 'navigate' ? '↵ visit' : intent.kind === 'search' ? '↵ search' : ''}
          </motion.span>
        ) : null}
      </motion.div>
    )
  }
)
