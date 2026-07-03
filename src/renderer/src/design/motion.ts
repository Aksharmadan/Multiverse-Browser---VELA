/**
 * The complete motion vocabulary (doc 05). Components consume these presets
 * and may not invent their own spring constants.
 */
import type { Transition, Variants } from 'framer-motion'

export const springs = {
  snap: { type: 'spring', stiffness: 700, damping: 40, mass: 0.8 },
  glide: { type: 'spring', stiffness: 260, damping: 30, mass: 1 },
  drift: { type: 'spring', stiffness: 120, damping: 22, mass: 1.2 },
  elastic: { type: 'spring', stiffness: 400, damping: 18, mass: 1 }
} as const satisfies Record<string, Transition>

/** 150ms fade used for every entrance/exit when reduced motion is on. */
export const reducedFade: Transition = { duration: 0.15, ease: 'easeOut' }

/** Standard surface entrance: scale + fade + blur resolve (doc 05). */
export function surfaceVariants(reducedMotion: boolean): Variants {
  if (reducedMotion) {
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: reducedFade },
      exit: { opacity: 0, transition: reducedFade }
    }
  }
  return {
    hidden: { opacity: 0, scale: 0.94, filter: 'blur(12px)' },
    visible: { opacity: 1, scale: 1, filter: 'blur(0px)', transition: springs.glide },
    exit: { opacity: 0, scale: 0.96, filter: 'blur(8px)', transition: springs.glide }
  }
}

/** Card hover/press grammar shared by every interactive card. */
export const cardInteraction = {
  whileHover: { y: -3, transition: springs.glide },
  whileTap: { scale: 0.97, transition: springs.snap }
} as const
