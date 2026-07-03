import { motion } from 'framer-motion'
import { orbPalettes } from '@/design/tokens'
import { useUiStore } from '@/stores/ui-store'

/**
 * VELA's face (spec: The Orb, Evolved) — rendered in the DOM, not WebGL, so it
 * is always crisp, never clips the viewport edge, and reads unmistakably as a
 * living AI presence rather than a stray 3D object. A glassy sphere with a
 * breathing halo whose color tracks the orb state (idle / thinking / …).
 */
export function AiOrb(): React.JSX.Element {
  const orbState = useUiStore((state) => state.orbState)
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const togglePanel = useUiStore((state) => state.togglePanel)
  const [core, glow] = orbPalettes[orbState]

  return (
    <motion.button
      type="button"
      aria-label="Vela intelligence — coming online in Milestone 2"
      data-cursor="interactive"
      className="vela-no-drag group absolute bottom-9 right-9 z-30 h-16 w-16 rounded-full"
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20, delay: 0.3 }}
      whileHover={reducedMotion ? undefined : { scale: 1.08 }}
      whileTap={reducedMotion ? undefined : { scale: 0.94 }}
      onClick={() => togglePanel('ai')}
    >
      {/* Breathing outer halo */}
      <motion.span
        className="pointer-events-none absolute -inset-3 rounded-full"
        style={{ background: `radial-gradient(circle, ${glow}55 0%, transparent 68%)` }}
        animate={reducedMotion ? undefined : { opacity: [0.5, 0.9, 0.5], scale: [0.92, 1.06, 0.92] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />
      {/* Glass sphere: bright highlight top-left → accent → dark rim */}
      <span
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle at 34% 30%, #ffffff 0%, ${core} 30%, ${glow} 58%, #0a0a12 100%)`,
          boxShadow: `inset -6px -7px 14px rgba(0,0,0,0.55), inset 3px 3px 8px ${core}88, 0 6px 22px ${glow}66`
        }}
        aria-hidden="true"
      />
      {/* Slow specular sheen sweep */}
      {reducedMotion ? null : (
        <motion.span
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
          aria-hidden="true"
        >
          <motion.span
            className="absolute inset-0"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.28) 40deg, transparent 90deg)'
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          />
        </motion.span>
      )}
      {/* Crisp top glint */}
      <span
        className="pointer-events-none absolute left-[30%] top-[24%] h-2 w-2.5 -rotate-12 rounded-full bg-white/80 blur-[1px]"
        aria-hidden="true"
      />
    </motion.button>
  )
}
