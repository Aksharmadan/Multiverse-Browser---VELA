# 07 — Browser Engine Integration

## Tab = WebContentsView

Each awake tab is a `WebContentsView` owned by `TabManager` in the main process:

- **Sandboxed**: `sandbox: true`, `contextIsolation: true`, no preload, no Node.
- **Positioned by the renderer**: `ContentFrame` (React) measures the active content region with
  a `ResizeObserver` and sends bounds over IPC; main clamps and applies. The 3D chrome literally
  frames the live page.
- **Only the active tab's view is attached.** Background awake tabs keep their WebContents alive
  (audio keeps playing) but detached — cheap and instant to swap.

## Live previews

On tab blur and every 30s while awake-but-inactive, `TabManager` calls `capturePage()` scaled to
480px wide, ships it as a data URL in the tab snapshot. Floating cards render this preview.
Hover requests a fresh capture (throttled 1/s).

## Sleep / wake (Memory & Sleep System)

```
awake ──20 min inactive──▶ asleep: webContents destroyed; {url, title, favicon,
                            snapshot, scroll position} retained in TabRecord
asleep ──click──▶ waking: new WebContentsView, navigate, restore scroll
                  UI shows light-bloom, card un-dims — never a white reload flash
                  (view is attached only after first paint: `did-finish-load`
                  or ready-to-show equivalent)
```

Sleeping tabs render as dim glass orbs drifting at the workspace edge (WebGL layer), one
draw call for all of them (instanced).

## Navigation pipeline

URL bar input → classifier: exact URL (has scheme/TLD) → navigate; localhost/IP → navigate;
otherwise → search engine (user setting, default DuckDuckGo). Every navigation passes
`SecurityPolicy.checkNavigation` (scheme allowlist: `https`, `http`, `about`; `file:`/`javascript:`
rejected).

## Window lifecycle & session

- `window.open` / target=_blank → intercepted via `setWindowOpenHandler` → new VELA tab, never a
  native popup.
- Session restore: `TabManager` serializes TabRecords to storage on change (debounced 1s);
  on launch, tabs restore *asleep* — zero startup cost, wake on click.
- Downloads: `session.on('will-download')` → tracked, surfaced to the Downloads vault (M2).
- Favicons: `page-favicon-updated`, cached to disk keyed by origin.

## Events pushed to renderer

`tabs:updated` carries the full lightweight snapshot array (id, url, title, favicon, state,
loading, canGoBack/Forward, preview version). Full-array push keeps the mirror trivially
consistent; at <200 tabs the payload is negligible. Previews ship separately (`tabs:preview`)
only for changed tabs — they're the heavy part.

## Multi-monitor (M4)

Each display gets a frameless child window sharing the same renderer universe via a
`region` coordinate offset; drag-across is a handoff animation between windows with the card
rendered in both during transit.
