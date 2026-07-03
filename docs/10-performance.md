# 10 — Performance Strategy

## Targets (non-negotiable, measured on M1 MacBook Air)

| Metric | Target |
|--------|--------|
| Interaction frame rate | 120 fps on ProMotion, never < 60 |
| Cold start → interactive workspace | < 1.5 s (launch animation runs *during* warm-up, so perceived start ≈ 0 wasted time) |
| Idle CPU (workspace, no page) | < 2% |
| Idle GPU | < 8% |
| Base RAM (0 awake tabs) | < 220 MB across all processes |
| Per sleeping tab | < 1 MB (just the TabRecord + preview) |

## The three render loops, kept apart

1. **React** re-renders only on *state* changes. Pointer position, scroll, animation frames
   never enter React — they flow through motion values → CSS custom properties → compositor,
   and through refs → R3F `useFrame`.
2. **WebGL** uses demand frameloop when calm (doc 09); continuous only during sequences.
3. **Framer Motion springs** animate `transform`/`opacity` exclusively — compositor-only
   properties. Animating layout properties (width/top/margin) is banned; layout changes use
   `layout` animations (FLIP) sparingly.

## Startup

- electron-vite pre-bundles main/preload; renderer code-splits: launch sequence + core shell in
  the entry chunk, Neural Console / settings / vault / themes lazy-loaded on first use.
- Three.js imported via per-module paths + tree shaking; drei cherry-picked.
- Session restores tabs *asleep* — zero WebContents at startup.
- Fonts subset + preloaded; no FOUT during the launch sequence (text appears at t=1.1s, fonts
  have ~1.1s head start).

## Memory

- Sleep system (doc 07) is the primary RAM lever: 20-min idle → WebContents destroyed.
- Preview snapshots: JPEG quality 70, ≤ 480px wide, LRU-capped at 50 MB, evicted-to-disk.
- WebGL: geometries/materials/textures disposed on theme switch; launch particle buffers
  disposed after the sequence; `useMemo` for all geometry construction.

## Discipline

- `React.Profiler` + why-did-you-render in dev; a visible FPS/GPU-time HUD behind a debug flag.
- Perf regression gate in CI (M3): startup time + idle CPU measured on every PR via Playwright
  trace; > 10% regression fails the build.
- Workers: readability extraction, search indexing, and (M3+) embeddings run in worker threads /
  utility processes — the main process stays responsive because it owns window compositing.
- Virtualize every list that can exceed ~50 items (history, downloads, bookmarks).

## Rust (M4+)

Profile first, rewrite second. Candidate hot paths: history/embedding search (SQLite FTS may
suffice), snapshot encoding, tab scheduling heuristics. Rust enters as N-API modules under
`src/native/`, consumed only by main — invisible to the renderer, aligned with the Tauri path.
