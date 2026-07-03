import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const STREAK_LENGTH = 3.2
const LIFE_SECONDS = 0.9

/**
 * Occasional shooting stars streaking across deep space (spec: the
 * environment should feel alive). One reused mesh, zero allocation per
 * spawn, silent for 5–13s between streaks.
 */
export function ShootingStars(): React.JSX.Element {
  const mesh = useRef<THREE.Mesh>(null)
  const state = useRef({
    active: false,
    t: 0,
    nextIn: 4 + Math.random() * 6,
    start: new THREE.Vector3(),
    velocity: new THREE.Vector3()
  })

  const { geometry, material } = useMemo(() => {
    // A thin quad with a head-to-tail alpha gradient baked into vertex colors.
    const geo = new THREE.PlaneGeometry(STREAK_LENGTH, 0.05, 8, 1)
    const colors = new Float32Array(geo.attributes['position']!.count * 4)
    for (let i = 0; i < geo.attributes['position']!.count; i += 1) {
      const x = (geo.attributes['position']!.getX(i) + STREAK_LENGTH / 2) / STREAK_LENGTH
      colors[i * 4] = 0.75
      colors[i * 4 + 1] = 0.88
      colors[i * 4 + 2] = 1.0
      colors[i * 4 + 3] = x * x
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 4))
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
    return { geometry: geo, material: mat }
  }, [])

  useFrame((_frame, delta) => {
    const s = state.current
    const node = mesh.current
    if (!node) return

    if (!s.active) {
      s.nextIn -= delta
      if (s.nextIn <= 0) {
        s.active = true
        s.t = 0
        s.start.set((Math.random() - 0.2) * 40, 8 + Math.random() * 8, -30 - Math.random() * 15)
        const angle = Math.PI * (1.05 + Math.random() * 0.25)
        s.velocity.set(Math.cos(angle) * 26, Math.sin(angle) * 12 - 6, 0)
        node.rotation.z = Math.atan2(s.velocity.y, s.velocity.x)
      }
      return
    }

    s.t += delta
    const progress = s.t / LIFE_SECONDS
    if (progress >= 1) {
      s.active = false
      s.nextIn = 5 + Math.random() * 8
      material.opacity = 0
      return
    }
    node.position.copy(s.start).addScaledVector(s.velocity, s.t)
    material.opacity = Math.sin(progress * Math.PI) * 0.9
  })

  return <mesh ref={mesh} geometry={geometry} material={material} />
}
