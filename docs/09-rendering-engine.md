# 09 — 3D Rendering & Shader Pipeline

## Canvas setup

One full-viewport R3F `Canvas` behind the DOM (`Layer 1` of the compositor, doc 02):
`antialias: false` (post-chain handles AA cheaper), `powerPreference: 'high-performance'`,
`dpr` clamped `[1, 2]`, frameloop **demand-driven in calm states** and continuous during
sequences (launch, transitions, drags). The scene renders because something moves, not because
time passes.

## Scene graph

```
SceneRoot
├── CameraRig            perspective 45°, pointer parallax + idle orbit (drift spring)
├── Lighting             1 key (theme-tinted, warmth-shifted) + 1 ambient + accent point on orb
├── Environment (theme)  DeepSpace | Aurora | Rain | ...  — hot-swappable module
│   ├── Starfield        GPU-instanced points, 3 parallax shells, custom point shader
│   └── NebulaPlane      full-screen-ish gradient noise shader, very low frequency
├── LaunchParticles      6k particles, curl-noise assembly (launch only, disposed after)
├── Orb                  icosphere + fresnel/noise displacement shader, palette-lerped by state
└── SleepingTabs (M2)    instanced dim orbs at workspace edge
```

## Custom GLSL

All shaders live beside their components (`*.glsl.ts` template strings, typed uniforms):
- **Orb shader**: vertex noise displacement (breathing amplitude uniform), fresnel rim,
  two-color palette lerp driven by orb state, time-warped by "thinking" intensity.
- **Nebula**: 3-octave value noise, palette from theme tokens, animated at 0.02 uv/s.
- **Starfield points**: size attenuation, twinkle via per-star phase, cursor-proximity
  brightening (cheap: distance in NDC space).
- **Launch particles**: positions integrated on CPU once per frame into a buffer attribute
  (6k × 3 floats — trivial); target positions sampled from wordmark SDF texture.

## Post-processing chain (@react-three/postprocessing, single pass merge)

Order: **Bloom** (luminance threshold 0.7, mip blur) → **DepthOfField** (focused on active-card
depth; disabled in calm idle) → **Vignette** (0.25) → **Noise** (film grain 0.04, screen blend)
→ **ChromaticAberration** (offset 0 normally; GSAP spikes it to 0.0015 for ≤120ms during
transitions only — never persistent).

Volumetric fog + god rays are theme-owned effects (Aurora, Cyber City) added in M3 with a
half-resolution raymarch pass. SSR on glass is *faked* in M1–M2 (cursor-tracked specular in DOM,
doc 03) — true SSR only if the GPU budget survives profiling.

## WebGPU

Renderer abstraction stays three.js-idiomatic; when WebGPURenderer stabilizes in our Electron's
Chromium, it's a constructor swap gated by a feature flag. Compute (embeddings, particle sims)
targets WebGPU compute in M4+ with WASM fallback.

## GPU budget (at 1440p, M1 scene)

| Item | Budget |
|------|--------|
| Draw calls | ≤ 30 (instancing mandatory for anything × N) |
| Particles | ≤ 10k active |
| Post chain | ≤ 2.5 ms GPU |
| Idle full-frame | ≤ 4 ms GPU (leaves headroom for the page itself — it shares the GPU) |

Every theme environment must pass this budget on an M1 MacBook Air before merging.
