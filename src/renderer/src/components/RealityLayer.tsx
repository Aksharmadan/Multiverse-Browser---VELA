import { type ReactNode } from 'react'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { springs, reducedFade } from '@/design/motion'
import { useUiStore } from '@/stores/ui-store'
import type { RealityLevel } from '@/stores/workspace-store'

interface RealityLayerProps {
  readonly level: RealityLevel
  readonly overview: ReactNode
  readonly nested: ReactNode
  readonly onAscend: () => void
  readonly ascendLabel: string
  /** Atmosphere tint flashed during the descend transition. */
  readonly accent: string
  readonly breadcrumbClassName?: string
}

/**
 * The shared nested-navigation primitive (spec: Layers Within Layers). Every
 * reality defines an overview/nested pair on top of this — Aether's galaxy →
 * planet interior, Terminal's login shell → session. Descending flies the
 * overview past the camera; ascending pulls back out. The breadcrumb is
 * always present in the nested state: nesting must never trap the user.
 */
export function RealityLayer({
  level,
  overview,
  nested,
  onAscend,
  ascendLabel,
  accent,
  breadcrumbClassName = ''
}: RealityLayerProps): React.JSX.Element {
  const reducedMotion = useUiStore((state) => state.reducedMotion)

  const variants: Variants = reducedMotion
    ? {
        enter: { opacity: 0 },
        center: { opacity: 1, transition: reducedFade },
        exit: { opacity: 0, transition: reducedFade }
      }
    : {
        // custom: 1 = this pane sits deeper (nested), -1 = shallower (overview).
        // Transform + opacity ONLY — animating filter blur on full-screen
        // layers rasterizes on the CPU every frame and tanks the frame rate.
        enter: (depth: number) => ({
          opacity: 0,
          scale: depth === 1 ? 0.9 : 1.25
        }),
        center: { opacity: 1, scale: 1, transition: springs.drift },
        exit: (depth: number) => ({
          opacity: 0,
          scale: depth === 1 ? 0.94 : 1.4,
          transition: springs.drift
        })
      }

  return (
    <div className="relative h-full min-h-0 w-full">
      <AnimatePresence initial={false} custom={level === 'nested' ? 1 : -1}>
        <motion.div
          key={level}
          className="absolute inset-0 flex min-h-0 flex-col"
          custom={level === 'nested' ? 1 : -1}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          {level === 'nested' ? nested : overview}
        </motion.div>
      </AnimatePresence>

      {/* Atmosphere flash on descend — flying through the planet's shell. */}
      <AnimatePresence>
        {level === 'nested' && !reducedMotion ? (
          <motion.div
            key="atmosphere"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at center, ${accent}2e 0%, transparent 65%)`
            }}
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            aria-hidden="true"
          />
        ) : null}
      </AnimatePresence>

      {level === 'nested' ? (
        <motion.button
          type="button"
          data-cursor="interactive"
          aria-label={ascendLabel}
          className={`pointer-events-auto absolute left-0 top-0 z-10 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] ${breadcrumbClassName}`}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={reducedMotion ? reducedFade : { ...springs.glide, delay: 0.3 }}
          whileHover={reducedMotion ? undefined : { x: -2 }}
          onClick={onAscend}
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          {ascendLabel}
        </motion.button>
      ) : null}
    </div>
  )
}
