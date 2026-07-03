import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { pointerX, pointerY } from '@/lib/pointer'
import { useUiStore } from '@/stores/ui-store'
import { useWorkspaceStore } from '@/stores/workspace-store'

const PARALLAX_AMPLITUDE = 0.35
const IDLE_ORBIT_AMPLITUDE = 0.06
const IDLE_ORBIT_PERIOD = 20
const LAUNCH_DOLLY_FROM = 9
const DOLLY_GALAXY = 8.6
const DOLLY_REST = 7

/**
 * The single perceptual camera (doc 05): pointer parallax + slow idle orbit,
 * plus the launch dolly-forward. DOM layers consume the same pointer source,
 * so all depth layers read as one rigid space.
 */
export function CameraRig(): null {
  const camera = useThree((state) => state.camera)
  const smoothed = useRef({ x: 0, y: 0 })

  useFrame((state, delta) => {
    const { launchPhase, reducedMotion } = useUiStore.getState()
    const t = state.clock.elapsedTime

    const targetX = reducedMotion ? 0 : pointerX.get()
    const targetY = reducedMotion ? 0 : pointerY.get()
    const ease = 1 - Math.exp(-delta * 3.5)
    smoothed.current.x += (targetX - smoothed.current.x) * ease
    smoothed.current.y += (targetY - smoothed.current.y) * ease

    const orbit = reducedMotion ? 0 : IDLE_ORBIT_AMPLITUDE
    const idleX = Math.sin((t / IDLE_ORBIT_PERIOD) * Math.PI * 2) * orbit
    const idleY = Math.cos((t / IDLE_ORBIT_PERIOD) * Math.PI * 2) * orbit * 0.6

    // Real dolly between layers: galaxy orbit sits further out; entering a
    // planet flies the camera in (spec: zoom is a camera move, not a swap).
    const launching = launchPhase !== 'workspace'
    const level = useWorkspaceStore.getState().level
    const dollyTarget = launching
      ? LAUNCH_DOLLY_FROM
      : level === 'overview'
        ? DOLLY_GALAXY
        : DOLLY_REST
    camera.position.z += (dollyTarget - camera.position.z) * (1 - Math.exp(-delta * 1.6))

    camera.position.x = smoothed.current.x * PARALLAX_AMPLITUDE + idleX
    camera.position.y = -smoothed.current.y * PARALLAX_AMPLITUDE + idleY
    camera.lookAt(0, 0, 0)
  })

  return null
}
