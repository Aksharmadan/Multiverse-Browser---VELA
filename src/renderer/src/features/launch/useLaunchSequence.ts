import { useEffect } from 'react'
import { gsap } from 'gsap'
import { useUiStore, type LaunchPhase } from '@/stores/ui-store'

/**
 * The ~2.1s launch choreography (doc 05). GSAP owns sequencing; the phases it
 * emits drive the particle shader, camera dolly, and DOM materialization.
 * Any key or click skips straight to the workspace. Reduced motion gets a
 * simple crossfade (phase jumps directly to 'workspace').
 */
export function useLaunchSequence(): void {
  useEffect(() => {
    const { reducedMotion, setLaunchPhase, skipLaunch, launchPhase, mode } = useUiStore.getState()
    if (launchPhase === 'workspace') return

    // The particle launch belongs to Aether. Booting into another reality
    // with an invisible 2s ceremony reads as a dead black screen — skip it.
    if (reducedMotion || mode !== 'aether') {
      skipLaunch()
      return
    }

    const phaseAt = (time: number, phase: LaunchPhase): [number, () => void] => [
      time,
      () => useUiStore.getState().setLaunchPhase(phase)
    ]

    const timeline = gsap.timeline()
    const beats: Array<[number, () => void]> = [
      phaseAt(0.2, 'assembling'),
      phaseAt(1.1, 'ignite'),
      phaseAt(1.35, 'materialize'),
      phaseAt(2.1, 'workspace')
    ]
    for (const [time, apply] of beats) {
      timeline.call(apply, undefined, time)
    }
    setLaunchPhase('void')

    const skip = (): void => {
      timeline.kill()
      useUiStore.getState().skipLaunch()
    }
    window.addEventListener('keydown', skip, { once: true })
    window.addEventListener('pointerdown', skip, { once: true })

    return () => {
      timeline.kill()
      window.removeEventListener('keydown', skip)
      window.removeEventListener('pointerdown', skip)
    }
  }, [])
}
