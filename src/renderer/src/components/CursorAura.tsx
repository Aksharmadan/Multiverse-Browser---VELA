import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'
import { springs } from '@/design/motion'
import { useUiStore } from '@/stores/ui-store'

type CursorMode = 'default' | 'interactive' | 'text'

/**
 * The premium cursor (doc 04): a soft glow dot with a trailing aura that
 * morphs by context and lights nearby glass via screen blending. Hidden for
 * reduced-motion users (native cursor restored in global.css).
 */
export function CursorAura(): React.JSX.Element | null {
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  // Light realities need a dark cursor — an ice glow disappears on paper.
  const onLight = useUiStore((state) => state.mode === 'paperwhite')
  const [mode, setMode] = useState<CursorMode>('default')
  const [visible, setVisible] = useState(false)
  const rawX = useMotionValue(-100)
  const rawY = useMotionValue(-100)
  const auraX = useSpring(rawX, { stiffness: 400, damping: 35, mass: 0.6 })
  const auraY = useSpring(rawY, { stiffness: 400, damping: 35, mass: 0.6 })
  const dot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const move = (event: PointerEvent): void => {
      rawX.set(event.clientX)
      rawY.set(event.clientY)
      if (dot.current) {
        dot.current.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`
      }
      setVisible(true)

      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, [contenteditable]')) setMode('text')
      else if (target?.closest('button, a, [data-cursor="interactive"]')) setMode('interactive')
      else setMode('default')
    }
    const leave = (): void => setVisible(false)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [rawX, rawY])

  if (reducedMotion) return null

  return (
    <div className="vela-cursor-aura pointer-events-none fixed inset-0 z-[100]" aria-hidden="true">
      <motion.div
        className="absolute rounded-full"
        style={{
          x: auraX,
          y: auraY,
          translateX: '-50%',
          translateY: '-50%',
          mixBlendMode: onLight ? 'multiply' : 'screen'
        }}
        animate={{
          width: mode === 'interactive' ? 40 : 26,
          height: mode === 'interactive' ? 40 : 26,
          opacity: visible ? (mode === 'interactive' ? 0.42 : 0.22) : 0,
          borderWidth: mode === 'interactive' ? 1 : 0
        }}
        transition={springs.glide}
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: onLight
              ? mode === 'interactive'
                ? 'radial-gradient(circle, rgba(26,26,33,0.18), transparent 70%)'
                : 'radial-gradient(circle, rgba(26,26,33,0.25), transparent 65%)'
              : mode === 'interactive'
                ? 'radial-gradient(circle, rgba(165,216,255,0.25), transparent 70%)'
                : 'radial-gradient(circle, rgba(165,216,255,0.35), transparent 65%)',
            border:
              mode === 'interactive'
                ? `1px solid ${onLight ? 'rgba(26,26,33,0.45)' : 'rgba(165,216,255,0.5)'}`
                : 'none'
          }}
        />
      </motion.div>
      <div
        ref={dot}
        className={`absolute h-1.5 w-1.5 rounded-full ${onLight ? 'bg-vela-black' : 'bg-vela-white'}`}
        style={{
          opacity: visible && mode !== 'text' ? 0.9 : 0,
          boxShadow: onLight ? '0 0 6px rgba(26,26,33,0.5)' : '0 0 8px rgba(165,216,255,0.8)'
        }}
      />
      {mode === 'text' && visible ? (
        <motion.div
          className={`absolute h-5 w-0.5 rounded ${onLight ? 'bg-vela-black/70' : 'bg-vela-ice'}`}
          style={{ x: auraX, y: auraY, translateX: '-50%', translateY: '-50%' }}
          animate={{ opacity: [0.9, 0.4, 0.9] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      ) : null}
    </div>
  )
}
