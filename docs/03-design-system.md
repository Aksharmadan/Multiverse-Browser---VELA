# 03 — Design System

## Voice

VELA's visual language is **"instrument panel of a starship built by a luxury watchmaker."**
Vast dark space, thin light, physical glass. Nothing decorative — every glow means something.

## Color

Colors are defined once as CSS custom properties (`styles/global.css`) and mirrored in
`design/tokens.ts` for WebGL (shaders can't read CSS vars).

### Primary (structure — 95% of every frame)

| Token          | Value       | Use |
|----------------|-------------|-----|
| `--vela-black` | `#050507`   | The void. App background, deepest layer |
| `--vela-graphite` | `#101014` | Panel bodies, recessed surfaces |
| `--vela-charcoal` | `#1A1A21` | Raised surfaces, hover states |
| `--vela-white` | `#F4F4F6`   | Primary text, never pure `#FFF` (too harsh on black) |
| `--vela-mist`  | `#8A8A96`   | Secondary text, hairlines at 20% alpha |

### Accent (meaning — used sparingly, always with intent)

| Token            | Value     | Meaning |
|------------------|-----------|---------|
| `--vela-ice`     | `#A5D8FF` | Ambient identity, idle orb, focus rings |
| `--vela-electric`| `#3B82F6` | Active/selected, primary actions |
| `--vela-aurora`  | `#A78BFA` | AI presence, intelligence surfaces |
| `--vela-emerald` | `#34D399` | Success, task complete, secure |
| `--vela-rose`    | `#FDA4AF` | Privacy/incognito, gentle warnings |
| `--vela-amber`   | `#FBBF24` | Thinking, downloads in flight |

**Rule: one accent hue per view.** If a screen glows blue and purple and green simultaneously,
it's wrong. Accents appear at ≤8% of pixels.

### Adaptive Ambient Theming
A single `--vela-warmth` scalar (0–1) shifts accent temperature with local time: `0` (deep night,
cooler ice) → `1` (dusk, amber-warmed). Applied as a subtle hue-rotate on ambient glows and the
environment's key light, recomputed every 10 minutes. Like a car cabin, you feel it without
noticing it.

## Typography

| Role     | Face | Notes |
|----------|------|-------|
| Display / wordmark | **Inter Tight**, weight 600, tracking `+0.08em` uppercase for the VELA mark | |
| UI       | **Inter** variable, 13–15px body, weight 450 | Optical sizing on |
| Data / URLs | **JetBrains Mono**, 12px | Tabular numerals |

Scale: 12 / 13 / 15 / 18 / 24 / 34 / 48 (1.33 ratio above 15). Line-height 1.5 body, 1.1 display.
Font scaling multiplier (accessibility) applies to the root `rem`.

## Materials

Materials are the design system's soul. Each is a named recipe (CSS class + matching WebGL
material) so "make it Living Glass" means one thing everywhere.

| Material | Recipe (DOM) | Where |
|----------|--------------|-------|
| **Living Glass** | `backdrop-blur(24px)` + `rgba(16,16,20,0.55)` + 1px inner border `rgba(244,244,246,0.08)` + specular top-edge highlight that tracks cursor | Panels, cards, sidebar |
| **Crystal** | blur(40px), near-transparent, prismatic edge gradient | Neural Console, modals |
| **Brushed Metal** | subtle vertical noise gradient, no blur | Toolbars, dividers |
| **Liquid Metal** | animated specular sweep (GLSL) | Orb shell, launch logo |
| **Soft Matte** | flat `--vela-graphite`, no border, large radius | Settings surfaces |
| **Carbon** | 2px weave texture at 3% alpha | Background structure |
| **Frosted Acrylic** | blur(64px) saturate(1.4) | Full-screen overlays |

**Light reaction:** every Living Glass surface listens to the global cursor position and renders
a specular highlight (radial gradient, `--vela-ice` at 6% alpha) at the nearest edge point.
Implemented once in `GlassPanel`, free everywhere.

## Elevation & depth

Five z-layers, each with a defined shadow + parallax coefficient:

| Layer | Shadow | Parallax (× pointer offset) |
|-------|--------|------------------------------|
| L0 environment | — | 1.0 (WebGL camera) |
| L1 workspace cards | `0 8px 32px rgba(0,0,0,0.5)` | 0.5 |
| L2 chrome (sidebar, search) | `0 12px 48px rgba(0,0,0,0.6)` | 0.25 |
| L3 overlays (console) | `0 24px 96px rgba(0,0,0,0.8)` | 0.1 |
| L4 cursor aura | — | 0 |

Radii: 10px (controls) / 16px (cards) / 24px (panels) / 999px (pills, orb).

## Iconography

1.5px stroke, rounded caps, 20×20 grid (Lucide as base, custom where identity matters).
Icons animate on interaction — a download icon's arrow drops, a bookmark's star settles.
