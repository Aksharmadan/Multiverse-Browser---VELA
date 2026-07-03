import { useCallback, useRef, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { surfaceVariants } from '@/design/motion'
import { useUiStore } from '@/stores/ui-store'

type Material = 'glass' | 'crystal' | 'acrylic' | 'matte'

interface GlassPanelProps {
  readonly material?: Material
  readonly className?: string
  readonly children: ReactNode
}

const materialClass: Record<Material, string> = {
  glass: 'material-glass',
  crystal: 'material-crystal',
  acrylic: 'material-acrylic',
  matte: 'material-matte'
}

/**
 * The universal surface (doc 04). Living Glass reacts to light: a specular
 * highlight follows the cursor across the panel, driven by CSS variables so
 * hover tracking never re-renders React.
 */
export function GlassPanel({
  material = 'glass',
  className = '',
  children
}: GlassPanelProps): React.JSX.Element {
  const element = useRef<HTMLDivElement>(null)
  const reducedMotion = useUiStore((state) => state.reducedMotion)

  const trackSpecular = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const node = element.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    node.style.setProperty('--spec-x', `${event.clientX - rect.left}px`)
    node.style.setProperty('--spec-y', `${event.clientY - rect.top}px`)
  }, [])

  return (
    <motion.div
      ref={element}
      className={`group relative overflow-hidden rounded-[var(--radius-panel)] ${materialClass[material]} ${className}`}
      variants={surfaceVariants(reducedMotion)}
      initial="hidden"
      animate="visible"
      exit="exit"
      onPointerMove={reducedMotion ? undefined : trackSpecular}
    >
      {reducedMotion ? null : (
        <div
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(280px circle at var(--spec-x, 50%) var(--spec-y, 0%), rgba(165, 216, 255, 0.07), transparent 70%)'
          }}
        />
      )}
      {children}
    </motion.div>
  )
}
