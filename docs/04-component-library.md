# 04 — UI Component Library

Every component below is built once, themed by material tokens, and animated by the motion
system (doc 05). No component is allowed to define its own colors, shadows, or spring constants —
it consumes tokens. This is how the entire app stays coherent.

## Primitives (`src/renderer/src/components/`)

| Component | Purpose | Signature behavior |
|-----------|---------|--------------------|
| `GlassPanel` | The universal surface. Material prop: `glass \| crystal \| matte \| acrylic` | Cursor-tracking specular edge highlight; enters with scale+blur spring |
| `GlowButton` | Primary interactive element | Magnetic pull toward cursor (≤4px), compress on press, elastic release, accent glow ring on focus-visible |
| `IconButton` | Chrome-level controls | Icon micro-animation on hover; 40px hit target regardless of visual size |
| `CursorAura` | Custom cursor layer | Soft glow dot + trailing aura; morphs by context (link → ring, drag → grip, loading → orbit); `mix-blend-mode: screen` lights nearby glass |
| `Hairline` | 1px dividers | `--vela-mist` at 12%, never full-opacity borders |
| `Pill` | Status chips, shortcuts hints | Monospace, carbon material |
| `Field` | Text input | Breathing idle glow (4s cycle), caret in accent color |
| `Toggle` | Settings switch | Liquid slide with squash-and-stretch, emerald when on |
| `Tooltip` | Hover hints | 400ms delay, rises 4px with fade, crystal material |
| `Scrim` | Overlay backdrop | Frosted acrylic, click-through-to-dismiss |

## Feature components (owned by their feature slice)

| Component | Feature | Notes |
|-----------|---------|-------|
| `UniversalSearchBar` | search | Center-stage pill; breathes while idle; expands into results on focus |
| `NeuralConsole` | console | ⌘K full-screen crystal sheet, drops from above with light trail; results split into live columns (Tabs / Web / Commands / AI) |
| `TabCard` | tabs | Floating Living Glass card with live snapshot, favicon, title; hover lifts + tilts toward cursor; close dissolves |
| `TabField` | tabs | Lays out tab cards in the workspace; drag with momentum |
| `ContentFrame` | tabs | Measures the region where the active WebContentsView is placed; reports bounds to main via ResizeObserver |
| `Sidebar` | sidebar | Auto-hiding glass rail, icons for AI / Bookmarks / Downloads / History / Notes |
| `OrbHost` | orb | DOM anchor + hit target for the WebGL orb; opens AI surface |

## Component rules

1. **No dead UI.** Every interactive element has hover, press, focus-visible, and disabled
   states designed — not browser defaults.
2. **Hit targets ≥ 40px**, even when the visual is smaller.
3. **`focus-visible` ring** is `--vela-ice` at 2px offset — always visible, never `outline: none`
   without replacement.
4. **All entrances/exits animated** via shared variants in `design/motion.ts`. A component that
   pops into existence unstyled is a bug.
5. **Reduced motion**: every component reads `uiStore.reducedMotion` and swaps springs for
   150ms opacity fades. This is wired into the shared variants, so components get it for free.
6. Props are strict TS interfaces; no `any`, no `[key: string]: unknown` escape hatches.
