import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { MultiverseModeId } from '@shared/models'
import { springs, reducedFade } from '@/design/motion'
import { useUiStore } from '@/stores/ui-store'

interface Reality {
  readonly id: MultiverseModeId | null
  readonly name: string
  readonly tagline: string
  readonly gradient: string
  readonly accent: string
  /** Tagline color — light cards need dark text. */
  readonly ink?: string
}

const realities: readonly Reality[] = [
  {
    id: 'aether',
    name: 'Aether',
    tagline: 'The spatial glass default — depth, light, and a living sky.',
    gradient: 'radial-gradient(ellipse at 30% 20%, #14213d 0%, #0a0f1e 45%, #050507 100%)',
    accent: 'var(--vela-ice)'
  },
  {
    id: 'terminal',
    name: 'Terminal',
    tagline: 'No chrome, no ceremony. A command line wrapped around the web.',
    gradient: 'linear-gradient(180deg, #050807 0%, #04120c 100%)',
    accent: 'var(--vela-emerald)'
  },
  {
    id: 'paperwhite',
    name: 'Paperwhite',
    tagline: 'Near-blank, high-contrast, typography-first. VELA gets out of the way.',
    gradient: 'linear-gradient(180deg, #f2f0ea 0%, #d9d5cb 100%)',
    accent: '#1a1a21',
    ink: 'rgba(26, 26, 33, 0.65)'
  },
  {
    id: 'cockpit',
    name: 'Cockpit',
    tagline: 'Data-dense flight deck for running many tabs at once.',
    gradient: 'linear-gradient(180deg, #10141a 0%, #1a1408 100%)',
    accent: 'var(--vela-amber)'
  },
  {
    id: 'nightfall',
    name: 'Nightfall',
    tagline: 'Dim, warm, ultra-low-stimulation. For 2am reading.',
    gradient: 'linear-gradient(180deg, #1a1208 0%, #0d0a07 100%)',
    accent: '#d9c6a8'
  }
]

/**
 * The Multiverse (spec upgrade): each reality is a genuinely distinct shell
 * around the same browsing engine — the session survives, only the world
 * changes. ⌘⇧M or the sidebar portal opens this selector.
 */
export function MultiverseSelector(): React.JSX.Element {
  const open = useUiStore((state) => state.multiverseOpen)
  const currentMode = useUiStore((state) => state.mode)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const setOpen = useUiStore((state) => state.setMultiverseOpen)
  const switchMode = useUiStore((state) => state.switchMode)
  const [focusIndex, setFocusIndex] = useState<number>(() =>
    realities.findIndex((reality) => reality.id === currentMode)
  )
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  // Keyboard-only flow: ⌘⇧M → arrows → Enter (doc 11 — the selector is fully
  // navigable without a mouse; locked realities are skipped).
  useEffect(() => {
    if (!open) return
    setFocusIndex(realities.findIndex((reality) => reality.id === useUiStore.getState().mode))
    setHoverIndex(null)
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault()
        const step = event.key === 'ArrowRight' ? 1 : -1
        setFocusIndex((index) => {
          let next = index
          for (let i = 0; i < realities.length; i += 1) {
            next = (next + step + realities.length) % realities.length
            if (realities[next]?.id !== null) return next
          }
          return index
        })
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        const target = realities[useUiStore.getState().multiverseOpen ? focusIndexRef.current : 0]
        if (target?.id) useUiStore.getState().switchMode(target.id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  // Ref mirror so the Enter handler reads the latest focus without re-binding.
  const focusIndexRef = useRefLatest(focusIndex)
  const emphasis = hoverIndex ?? focusIndex

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="material-acrylic fixed inset-0 z-50 flex flex-col items-center justify-center gap-10"
          role="dialog"
          aria-modal="true"
          aria-label="Multiverse — choose a reality"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reducedMotion ? reducedFade : { duration: 0.25 }}
          onClick={() => setOpen(false)}
        >
          <motion.h2
            className="text-sm font-semibold uppercase tracking-[0.3em] text-vela-mist"
            initial={reducedMotion ? undefined : { y: -12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={springs.glide}
          >
            Choose your reality
          </motion.h2>

          <div className="flex max-w-[92vw] flex-wrap items-stretch justify-center gap-4">
            {realities.map((reality, index) => {
              const locked = reality.id === null
              const isCurrent = reality.id === currentMode
              const isEmphasized = emphasis === index
              const dimmed = !locked && emphasis !== index && emphasis >= 0
              return (
                // The button's hit box never moves — emphasis/hover animates
                // the visual inside. A shifting click target drops clicks
                // onto the dismiss scrim (learned twice now).
                <motion.button
                  key={reality.name}
                  type="button"
                  disabled={locked}
                  data-cursor="interactive"
                  aria-label={
                    locked ? `${reality.name} — coming soon` : `Enter ${reality.name}`
                  }
                  className="relative h-52 w-44 text-left"
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reducedMotion ? reducedFade : { ...springs.glide, delay: 0.05 + index * 0.04 }
                  }
                  onPointerEnter={() => {
                    if (!locked) setHoverIndex(index)
                  }}
                  onPointerLeave={() => setHoverIndex(null)}
                  onClick={(event) => {
                    event.stopPropagation()
                    if (reality.id !== null) switchMode(reality.id)
                  }}
                >
                  <motion.span
                    className={`material-glass absolute inset-0 block overflow-hidden rounded-[var(--radius-panel)] ${
                      isCurrent ? 'ring-1 ring-vela-ice/50' : ''
                    } ${isEmphasized && !locked ? 'ring-1 ring-vela-ice/70' : ''}`}
                    style={{ transformPerspective: 700 }}
                    whileHover={locked || reducedMotion ? undefined : { rotateX: 4, rotateY: -3 }}
                    animate={
                      locked
                        ? { opacity: [0.35, 0.5, 0.35] }
                        : {
                            opacity: dimmed ? 0.55 : 1,
                            y: isEmphasized && !reducedMotion ? -6 : 0,
                            scale: isEmphasized && !reducedMotion ? 1.03 : 1
                          }
                    }
                    transition={
                      reducedMotion
                        ? reducedFade
                        : locked
                          ? { opacity: { duration: 3.2, repeat: Infinity }, ...springs.glide }
                          : springs.glide
                    }
                  >
                    <span
                      className="absolute inset-0"
                      style={{ background: reality.gradient }}
                      aria-hidden="true"
                    />
                    <span className="relative flex h-full flex-col justify-end gap-1.5 p-4">
                    <span
                      className="text-lg font-semibold tracking-wide"
                      style={{ color: reality.accent }}
                    >
                      {reality.name}
                    </span>
                    <span
                      className="text-[11px] leading-relaxed"
                      style={{ color: reality.ink ?? 'rgba(244, 244, 246, 0.7)' }}
                    >
                      {reality.tagline}
                    </span>
                      {isCurrent ? (
                        <span className="text-[10px] font-mono uppercase tracking-widest text-vela-ice/70">
                          current
                        </span>
                      ) : null}
                    </span>
                  </motion.span>
                </motion.button>
              )
            })}
          </div>

          <p className="text-[11px] text-vela-mist">
            Your tabs travel with you — only the shell changes.
          </p>

          <button
            type="button"
            aria-label="Close multiverse"
            data-cursor="interactive"
            className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full border border-vela-mist/20 text-vela-mist hover:text-vela-white"
            onClick={(event) => {
              event.stopPropagation()
              setOpen(false)
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

function useRefLatest<T>(value: T): { readonly current: T } {
  const ref = useState(() => ({ current: value }))[0]
  ref.current = value
  return ref
}

/**
 * The void between realities: a black veil that swallows the old shell and
 * releases the new one (spec: dissolve → void → materialize, <1s).
 */
export function ModeTransitionVeil(): React.JSX.Element | null {
  const transition = useUiStore((state) => state.modeTransition)
  if (transition === 'idle') return null
  return (
    <motion.div
      className="fixed inset-0 z-[90] bg-vela-black"
      initial={{ opacity: transition === 'out' ? 0 : 1 }}
      animate={{ opacity: transition === 'out' ? 1 : 0 }}
      transition={{ duration: 0.38, ease: 'easeInOut' }}
      aria-hidden="true"
    />
  )
}
