# 01 — Folder Structure

VELA uses a **feature-based architecture** with hard process boundaries. The three Electron
process domains (`main`, `preload`, `renderer`) never import from each other except through
`shared/`, which contains only types and pure functions. This is the seam that makes a future
Tauri migration possible: `shared/` becomes the contract, `main/` gets rewritten in Rust,
`renderer/` ships unchanged.

```
vela/
├── docs/                          # These 13 design documents
├── resources/                     # App icons, packaged assets
├── src/
│   ├── shared/                    # ONLY types + pure functions. No Electron, no DOM.
│   │   ├── ipc.ts                 # IPC channel names + payload contracts (single source of truth)
│   │   ├── models.ts              # Tab, Workspace, Bookmark, HistoryEntry, Download
│   │   └── result.ts              # Result<T, E> for fallible cross-process calls
│   │
│   ├── main/                      # Electron main process (Node). Future Rust/Tauri target.
│   │   ├── index.ts               # Bootstrap, security defaults, single-instance lock
│   │   ├── windows/
│   │   │   └── main-window.ts     # Frameless window, vibrancy, lifecycle
│   │   ├── tabs/
│   │   │   └── tab-manager.ts     # WebContentsView orchestration, sleep/wake, snapshots
│   │   ├── ipc/
│   │   │   └── register.ts        # All ipcMain handlers, validated at the boundary
│   │   ├── storage/
│   │   │   ├── storage.ts         # StorageAdapter interface
│   │   │   └── json-storage.ts    # M1 adapter (atomic writes). SQLite adapter lands M2.
│   │   └── security/
│   │       └── policy.ts          # CSP, permission handler, navigation guards
│   │
│   ├── preload/
│   │   └── index.ts               # contextBridge — the ONLY door between worlds. Typed.
│   │
│   └── renderer/                  # The experience. React + R3F. No Node access, ever.
│       ├── index.html
│       └── src/
│           ├── main.tsx
│           ├── App.tsx            # Launch → Workspace state machine
│           ├── design/            # Design system as code
│           │   ├── tokens.ts      # Colors, materials, radii, z-layers
│           │   └── motion.ts      # Spring presets, durations, easings
│           ├── components/        # Dumb, reusable, beautiful
│           │   ├── GlassPanel.tsx
│           │   ├── GlowButton.tsx
│           │   └── CursorAura.tsx
│           ├── scene/             # The 3D world (R3F)
│           │   ├── SceneRoot.tsx  # Canvas, post-processing chain
│           │   ├── CameraRig.tsx  # Mouse-parallax cinematic camera
│           │   ├── Orb.tsx        # The AI orb (custom GLSL)
│           │   ├── LaunchParticles.tsx
│           │   └── environments/
│           │       └── DeepSpace.tsx
│           ├── features/          # Vertical slices. Each owns its UI + store + logic.
│           │   ├── launch/        # Startup sequence choreography
│           │   ├── search/        # Universal search bar
│           │   ├── console/       # Neural Console (⌘K)
│           │   ├── tabs/          # Floating tab cards + content frame
│           │   └── sidebar/       # Glass rail
│           ├── stores/            # Zustand. One store per domain.
│           │   ├── ui-store.ts
│           │   └── tab-store.ts
│           ├── lib/
│           │   └── vela.ts        # Typed accessor for window.vela (preload bridge)
│           └── styles/
│               └── global.css     # Tailwind v4 entry + CSS custom properties
│
├── tests/                         # Vitest unit + integration; Playwright e2e (M2+)
├── electron.vite.config.ts
├── tsconfig.json / tsconfig.node.json / tsconfig.web.json
└── package.json
```

## Rules

1. **`shared/` is sacred.** Types and pure functions only. If it imports `electron` or touches
   `window`, the PR is rejected.
2. **Features are vertical.** `features/tabs/` owns its components, hooks, and helpers. Cross-
   feature communication goes through stores, never direct imports of another feature's internals.
3. **`components/` is horizontal.** Anything there must be usable by any feature with zero
   feature knowledge.
4. **One store per domain**, colocated in `stores/` so cross-store selectors are auditable.
5. **Rust modules** (M4+) slot in as `src/native/` with N-API bindings, consumed only by `main/`.
