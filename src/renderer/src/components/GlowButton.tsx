import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { springs } from '@/design/motion'
import { useUiStore } from '@/stores/ui-store'

interface GlowButtonProps {
  readonly onClick?: () => void
  readonly label: string
  readonly children: ReactNode
  readonly accent?: boolean
  readonly className?: string
}

/**
 * Primary interactive element (doc 04): lift on hover, compress on press,
 * elastic release. 40px minimum hit target regardless of visual size.
 */
export function GlowButton({
  onClick,
  label,
  children,
  accent = false,
  className = ''
}: GlowButtonProps): React.JSX.Element {
  const reducedMotion = useUiStore((state) => state.reducedMotion)

  return (
    <motion.button
      type="button"
      aria-label={label}
      data-cursor="interactive"
      onClick={onClick}
      className={`vela-no-drag inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-[var(--radius-control)] px-3 text-sm font-medium ${
        accent
          ? 'bg-vela-electric/15 text-vela-ice'
          : 'bg-transparent text-vela-mist hover:text-vela-white'
      } ${className}`}
      whileHover={reducedMotion ? undefined : { y: -2, transition: springs.glide }}
      whileTap={reducedMotion ? undefined : { scale: 0.94, transition: springs.snap }}
    >
      {children}
    </motion.button>
  )
}
