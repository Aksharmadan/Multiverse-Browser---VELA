import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useUiStore } from '@/stores/ui-store'

const PARTICLE_COUNT = 6000
const WORDMARK = 'VELA'

const vertex = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aTarget;
  attribute float aPhase;
  uniform float uAssemble;   // 0 scattered → 1 wordmark formed
  uniform float uDisperse;   // 0 held → 1 blown outward into the starfield
  varying float vAlpha;

  void main() {
    // Ease toward the glyph with a per-particle stagger, then a noisy swirl
    // that dies out as assembly completes.
    float t = clamp(uAssemble * 1.25 - aPhase * 0.25, 0.0, 1.0);
    float ease = t * t * (3.0 - 2.0 * t);
    vec3 pos = mix(aStart, aTarget, ease);

    float swirl = (1.0 - ease) * 0.6;
    pos.x += sin(aPhase * 12.0 + uAssemble * 6.0) * swirl;
    pos.y += cos(aPhase * 9.0 + uAssemble * 5.0) * swirl;

    // Dispersal: radial burst with per-particle speed, fading as it travels.
    vec3 out_dir = normalize(aTarget + vec3(0.001));
    pos += out_dir * uDisperse * (6.0 + aPhase * 14.0);

    vAlpha = ease * (1.0 - uDisperse);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (2.2 + aPhase * 1.4) * (60.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIgnite;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.5, 0.08, d);
    vec3 color = uColor * (1.0 + uIgnite * 2.5);
    gl_FragColor = vec4(color, core * vAlpha);
  }
`

/** Sample the wordmark's pixels into particle target positions. */
function sampleWordmark(): Float32Array {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 180
  const ctx = canvas.getContext('2d')
  const targets = new Float32Array(PARTICLE_COUNT * 3)
  if (!ctx) return targets

  ctx.fillStyle = '#fff'
  ctx.font = '600 130px Inter, "SF Pro Display", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const letterSpacing = 18
  const totalWidth = ctx.measureText(WORDMARK).width + letterSpacing * (WORDMARK.length - 1)
  let x = canvas.width / 2 - totalWidth / 2
  for (const letter of WORDMARK) {
    const w = ctx.measureText(letter).width
    ctx.fillText(letter, x + w / 2, canvas.height / 2)
    x += w + letterSpacing
  }

  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const lit: Array<[number, number]> = []
  for (let py = 0; py < canvas.height; py += 2) {
    for (let px = 0; px < canvas.width; px += 2) {
      const alpha = data[(py * canvas.width + px) * 4 + 3] ?? 0
      if (alpha > 128) lit.push([px, py])
    }
  }

  const scale = 0.011
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const sample = lit[Math.floor(Math.random() * lit.length)] ?? [canvas.width / 2, canvas.height / 2]
    targets[i * 3] = (sample[0] - canvas.width / 2) * scale
    targets[i * 3 + 1] = -(sample[1] - canvas.height / 2) * scale
    targets[i * 3 + 2] = (Math.random() - 0.5) * 0.25
  }
  return targets
}

/**
 * The launch sequence's particle system (doc 05): ~6k particles flow from a
 * scattered sphere into the VELA wordmark, ignite, then disperse into the
 * starfield. Mounted only while launching; buffers are disposed on unmount.
 */
export function LaunchParticles(): React.JSX.Element {
  const material = useRef<THREE.ShaderMaterial>(null)
  const progress = useRef({ assemble: 0, disperse: 0, ignite: 0, elapsed: 0 })

  const { geometry, uniforms } = useMemo(() => {
    const starts = new Float32Array(PARTICLE_COUNT * 3)
    const phases = new Float32Array(PARTICLE_COUNT)
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 7 + Math.random() * 9
      starts[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      starts[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      starts[i * 3 + 2] = r * Math.cos(phi) - 3
      phases[i] = Math.random()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(starts.slice(), 3))
    geo.setAttribute('aStart', new THREE.BufferAttribute(starts, 3))
    geo.setAttribute('aTarget', new THREE.BufferAttribute(sampleWordmark(), 3))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    return {
      geometry: geo,
      uniforms: {
        uAssemble: { value: 0 },
        uDisperse: { value: 0 },
        uIgnite: { value: 0 },
        uColor: { value: new THREE.Color('#a5d8ff') }
      }
    }
  }, [])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((_state, delta) => {
    const phase = useUiStore.getState().launchPhase
    const p = progress.current
    p.elapsed += delta

    const approach = (current: number, target: number, speed: number): number =>
      current + (target - current) * Math.min(1, delta * speed)

    if (phase === 'assembling') {
      p.assemble = Math.min(1, p.assemble + delta / 0.9)
    }
    if (phase === 'ignite') {
      p.assemble = 1
      p.ignite = approach(p.ignite, 1, 10)
    }
    if (phase === 'materialize' || phase === 'workspace') {
      p.ignite = approach(p.ignite, 0, 4)
      p.disperse = Math.min(1, p.disperse + delta / 0.6)
    }

    if (material.current) {
      material.current.uniforms['uAssemble']!.value = p.assemble
      material.current.uniforms['uDisperse']!.value = p.disperse
      material.current.uniforms['uIgnite']!.value = p.ignite
    }
  })

  return (
    <points geometry={geometry}>
      <shaderMaterial
        ref={material}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
