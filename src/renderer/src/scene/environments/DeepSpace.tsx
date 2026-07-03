import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ShootingStars } from '../ShootingStars'

const SHELLS = [22, 34, 48] as const

/**
 * Adaptive particle budget (doc 10): read the GPU renderer string once and
 * scale the starfield. Integrated/unknown GPUs get a lighter sky — depth over
 * density, never jank.
 */
function starBudget(gl: THREE.WebGLRenderer): number {
  try {
    const context = gl.getContext()
    const info = context.getExtension('WEBGL_debug_renderer_info')
    const renderer = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    return /Apple|NVIDIA|Radeon|GeForce/i.test(renderer) ? 2600 : 1200
  } catch {
    return 1200
  }
}

const starVertex = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  uniform float uTime;
  varying float vTwinkle;
  void main() {
    vTwinkle = 0.65 + 0.35 * sin(uTime * 0.8 + aPhase);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (140.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`

const starFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vTwinkle;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.05, d) * vTwinkle;
    gl_FragColor = vec4(uColor, alpha);
  }
`

const nebulaVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/** 3-octave value noise over a very dark blue/violet palette (doc 09). */
const nebulaFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uViolet;
  uniform vec3 uBlue;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    v += 0.5 * noise(p);
    v += 0.25 * noise(p * 2.1);
    v += 0.125 * noise(p * 4.3);
    return v;
  }

  void main() {
    vec2 uv = vUv * 3.0 + vec2(uTime * 0.008, uTime * 0.005);
    float n = fbm(uv);
    float m = fbm(uv * 0.5 + 7.0 - uTime * 0.004);
    vec3 color = uDeep;
    color = mix(color, uViolet, smoothstep(0.45, 0.85, n) * 0.35);
    color = mix(color, uBlue, smoothstep(0.55, 0.95, m) * 0.22);
    float vignette = smoothstep(1.25, 0.25, length(vUv - 0.5) * 2.0);
    gl_FragColor = vec4(color * vignette, 1.0);
  }
`

/**
 * The Deep Space environment: instanced starfield across three parallax shells
 * plus a slow nebula backdrop. Entire environment ≤ 4 draw calls (doc 09).
 */
export function DeepSpace(): React.JSX.Element {
  const gl = useThree((state) => state.gl)
  const starCount = useMemo(() => starBudget(gl), [gl])
  const starUniforms = useMemo(() => ({ uTime: { value: 0 }, uColor: { value: new THREE.Color('#cfe4ff') } }), [])
  const nebulaUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#050507') },
      uViolet: { value: new THREE.Color('#14101f') },
      uBlue: { value: new THREE.Color('#0a1120') }
    }),
    []
  )

  const geometry = useMemo(() => {
    const positions = new Float32Array(starCount * 3)
    const phases = new Float32Array(starCount)
    const sizes = new Float32Array(starCount)
    for (let i = 0; i < starCount; i += 1) {
      const shell = SHELLS[i % SHELLS.length] ?? 30
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = shell * (0.85 + Math.random() * 0.3)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.6
      positions[i * 3 + 2] = -Math.abs(r * Math.cos(phi)) - 4
      phases[i] = Math.random() * Math.PI * 2
      sizes[i] = 0.6 + Math.random() * 1.6
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    return geo
  }, [starCount])

  const points = useRef<THREE.Points>(null)

  useFrame((state) => {
    starUniforms.uTime.value = state.clock.elapsedTime
    nebulaUniforms.uTime.value = state.clock.elapsedTime
    if (points.current) {
      points.current.rotation.y = state.clock.elapsedTime * 0.004
    }
  })

  return (
    <group>
      <mesh position={[0, 0, -60]} scale={[220, 130, 1]}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          vertexShader={nebulaVertex}
          fragmentShader={nebulaFragment}
          uniforms={nebulaUniforms}
          depthWrite={false}
        />
      </mesh>
      <points ref={points} geometry={geometry}>
        <shaderMaterial
          vertexShader={starVertex}
          fragmentShader={starFragment}
          uniforms={starUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <ShootingStars />
      <ShootingStars />
    </group>
  )
}
