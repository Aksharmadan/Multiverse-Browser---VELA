# 02 — System Architecture

## The three-layer compositor

VELA's defining architectural decision: the screen is a sandwich of three independently-rendered
layers, composited by the OS.

```
┌──────────────────────────────────────────────────────┐
│  LAYER 3 — WebContentsView (actual web pages)        │  ← Chromium renderers, sandboxed,
│  positioned/sized by main process on IPC command     │    one per awake tab
├──────────────────────────────────────────────────────┤
│  LAYER 2 — DOM UI (React)                            │  ← Glass panels, search, cards, text.
│  Crisp text, accessibility tree, keyboard nav        │    Parallax via CSS 3D transforms
├──────────────────────────────────────────────────────┤
│  LAYER 1 — WebGL Scene (R3F)                         │  ← Environment, particles, orb,
│  Full-viewport canvas, post-processing chain         │    lighting, launch sequence
└──────────────────────────────────────────────────────┘
```

**Why not render everything in WebGL?** Text legibility, accessibility, and input handling are
solved problems in the DOM and unsolved in WebGL. The spatial feel comes from Layer 1's depth +
Layer 2's parallax transforms sharing one camera model (`CameraRig` publishes a normalized
pointer offset that both layers consume). The user perceives one continuous space; we get crisp
text and a real accessibility tree for free.

**Why WebContentsView and not `<webview>`/iframe?** `<webview>` is deprecated-in-spirit and slow;
iframes can't host arbitrary sites (X-Frame-Options). `WebContentsView` gives each tab a real,
sandboxed Chromium renderer with full site compatibility, controlled entirely from the main
process.

## Process topology

```
┌─────────────────────────────────────────────────────────────┐
│ MAIN PROCESS (Node)                                         │
│  MainWindow ── TabManager ── StorageAdapter ── SecurityPolicy│
│       │            │                                         │
│       │      WebContentsView × N (one per awake tab)         │
└───────┼─────────────────────────────────────────────────────┘
        │ typed IPC (invoke/handle + push events)
┌───────┼───────────────┐
│ PRELOAD (isolated)    │  contextBridge exposes `window.vela` — a frozen, typed API surface.
└───────┼───────────────┘  No Node primitives ever cross this line.
┌───────┴─────────────────────────────────────────────────────┐
│ RENDERER (sandboxed)                                        │
│  React App ── Zustand stores ── R3F Scene                   │
│  Stores mirror main-process truth; renderer is a view layer.│
└─────────────────────────────────────────────────────────────┘
```

## Data flow: opening a tab

1. User submits URL in Universal Search → `tabStore.openTab(url)`
2. Store calls `window.vela.tabs.create(url)` → IPC `tabs:create`
3. `TabManager` creates a `WebContentsView` (sandboxed, no preload), attaches it, navigates
4. Main pushes `tabs:updated` events (title, favicon, loading state) → store updates → card animates in
5. On tab blur, `TabManager` captures a snapshot (`capturePage`) → card shows a live preview
6. Inactive 20 min → view destroyed, snapshot + URL retained → tab "sleeps" (dim orb at workspace edge). Click → recreate view, light-bloom wake animation.

## IPC contract

All channels, payloads, and event shapes live in `src/shared/ipc.ts`. Main validates every
incoming payload at the boundary (never trusts the renderer). Renderer accesses IPC only through
`window.vela`, never raw `ipcRenderer`. Adding a channel means editing the shared contract first —
the compiler then forces both sides to implement it.

## State ownership

| Domain                     | Source of truth | Mirror                    |
|----------------------------|-----------------|---------------------------|
| Tab lifecycle, navigation  | Main process    | `tab-store` via push events |
| UI state (launch, focus, theme, console) | Renderer | —              |
| Persistence (bookmarks, history, settings) | Main (StorageAdapter) | TanStack Query in renderer |
| AI conversation state      | Renderer        | context snapshots requested from main |

## Tauri migration path

Everything left of the preload line is replaceable: `shared/ipc.ts` becomes the Tauri command
schema, `TabManager` maps to native webviews, `StorageAdapter` is already an interface. The
renderer — 90% of the code — ships unchanged.
