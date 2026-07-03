import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'
import { CameraRig } from './CameraRig'
import { DeepSpace } from './environments/DeepSpace'
import { LaunchParticles } from './LaunchParticles'
import { useUiStore } from '@/stores/ui-store'
import { useTabStore } from '@/stores/tab-store'

/**
 * Layer 1 of the compositor (doc 02): the full-viewport WebGL environment.
 *
 * Performance contract (doc 10): the moment a page is active and covering the
 * workspace, the entire loop freezes (`frameloop="never"`) — a galaxy nobody
 * can see costs zero GPU. The Terminal reality doesn't mount a canvas at all.
 */
export function SceneRoot(): React.JSX.Element | null {
  const launching = useUiStore((state) => state.launchPhase !== 'workspace')
  const reducedMotion = useUiStore((state) => state.reducedMotion)
  const mode = useUiStore((state) => state.mode)
  const consoleOpen = useUiStore((state) => state.consoleOpen)
  const multiverseOpen = useUiStore((state) => state.multiverseOpen)
  const hasActivePage = useTabStore((state) => state.tabs.some((tab) => tab.isActive))

  // Only Aether lives in a 3D environment; every other reality owns the whole
  // screen with zero WebGL cost.
  if (mode !== 'aether') return null

  const frozen = hasActivePage && !consoleOpen && !multiverseOpen && !launching

  return (
    <div className="fixed inset-0" aria-hidden="true" style={{ pointerEvents: 'none' }}>
      <Canvas
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        dpr={[1, 1.75]}
        frameloop={frozen ? 'never' : 'always'}
        camera={{ fov: 45, position: [0, 0, 9], near: 0.1, far: 200 }}
      >
        <color attach="background" args={['#050507']} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[4, 6, 8]} intensity={0.6} color="#a5d8ff" />
        <CameraRig />
        <Suspense fallback={null}>
          <DeepSpace />
          {launching && !reducedMotion ? <LaunchParticles /> : null}
        </Suspense>
        {reducedMotion || frozen ? null : (
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.85} luminanceThreshold={0.55} mipmapBlur />
            <Vignette darkness={0.55} offset={0.28} />
            <Noise opacity={0.04} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  )
}
