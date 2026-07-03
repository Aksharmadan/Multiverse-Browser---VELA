/**
 * The shared camera-pointer source (doc 05): one window listener feeds both
 * the WebGL camera rig and the DOM parallax layers, so all depth layers move
 * as one rigid space. Values are normalized to [-1, 1] and never enter React —
 * consumers smooth them with useSpring (DOM) or frame-lerp (WebGL).
 */
import { motionValue, type MotionValue } from 'framer-motion'

export const pointerX: MotionValue<number> = motionValue(0)
export const pointerY: MotionValue<number> = motionValue(0)

let installed = false

export function installPointerTracking(): void {
  if (installed) return
  installed = true
  window.addEventListener(
    'pointermove',
    (event) => {
      pointerX.set((event.clientX / window.innerWidth) * 2 - 1)
      pointerY.set((event.clientY / window.innerHeight) * 2 - 1)
    },
    { passive: true }
  )
}
