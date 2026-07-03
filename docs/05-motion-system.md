# 05 — Motion & Physics System

Motion is VELA's accent, not its wallpaper. The rule: **movement communicates causality, weight,
or state — or it doesn't exist.**

## Spring vocabulary (`design/motion.ts`)

All interactive motion uses springs (Framer Motion), never duration curves. Four named springs
cover the entire app — components may not invent their own constants:

| Name | stiffness / damping / mass | Feel | Used for |
|------|---------------------------|------|----------|
| `snap` | 700 / 40 / 0.8 | Instant, confident | Press feedback, toggles, focus rings |
| `glide` | 260 / 30 / 1 | Smooth, premium | Panel entrances, card hover lift, layout shifts |
| `drift` | 120 / 22 / 1.2 | Heavy, cinematic | Camera moves, workspace transitions, orb |
| `elastic` | 400 / 18 / 1 | Playful overshoot | Click release, wake-up blooms, drops |

Choreographed sequences (launch, theme changes) use GSAP timelines; GSAP owns *sequencing*,
springs own *interaction*. The two never animate the same property.

## Interaction grammar

| Event | Recipe |
|-------|--------|
| Hover | lift `y: -3px` + shadow deepen + specular brighten + tilt ≤2° toward cursor (`glide`) |
| Press | scale `0.97` (`snap`) |
| Release | scale back with `elastic` |
| Open | scale `0.94→1` + opacity + `blur(12px)→0` (`glide`), children stagger 30ms |
| Close | scale `→0.96` + opacity + particle dissolve on WebGL layer for cards |
| Drag | 1:1 tracking with 40ms position smoothing = perceived weight; on release, momentum decays with friction 0.92/frame; workspace edges are soft springs, not walls |

Nothing ever `display:none`s into existence. Everything arrives from somewhere.

## The launch sequence (~2.1s, skippable with any key)

GSAP master timeline, all times from t=0:

| t (ms) | Beat |
|--------|------|
| 0–300 | Black. A single ambient glow breathes in at center (WebGL) |
| 200–1100 | ~6,000 particles flow inward along curl-noise paths and assemble the VELA wordmark |
| 1100–1300 | Wordmark ignites — bloom spike, one frame of chromatic aberration — then light expands outward as a shockwave ring |
| 1300–1700 | Particles disperse into the Deep Space starfield; camera begins its dolly forward |
| 1500–1900 | Glass panels materialize (scale+blur springs, 60ms stagger); search bar grows from a horizontal beam of light |
| 1900–2100 | Camera settles; orb fades in bottom-right; idle state begins |

Reduced motion: single 400ms crossfade from black to workspace. Same destination, no journey.

## Camera model

One perceptual camera drives both layers:

- `CameraRig` (WebGL): position eased toward `pointer * 0.35` world units with `drift` spring;
  slow idle orbit (±0.5°, 20s period) so the scene never freezes.
- DOM layers apply `translate3d(pointer.x * k, pointer.y * k, 0)` where `k` is the layer's
  parallax coefficient (doc 03). Same pointer source, same easing → layers feel rigidly
  connected in depth.
- Tab focus: camera dollies 0.4 units toward the active card's world anchor (`drift`).

## Idle life

The app must never look frozen: search bar glow breathes (4s sine), orb breathes (5s, slightly
out of phase), starfield drifts, specular highlights track the cursor. Total idle GPU cost
budgeted < 8% (doc 10).

## Physics (M3)

Rapier (WASM) drives tab-card throwing/collision and Tab Gravity (embedding-similar tabs attract
with inverse-square force, capped). Until M3, momentum drag is hand-rolled (friction decay above)
— it covers 90% of the perceived physics at 1% of the cost.

## Reduced motion

`uiStore.reducedMotion` (OS setting ∪ user override). When on: springs → 150ms fades, launch →
crossfade, camera parallax → off, idle breathing → off, particle effects → off. Enforced at the
motion-token layer so no component needs its own logic.
