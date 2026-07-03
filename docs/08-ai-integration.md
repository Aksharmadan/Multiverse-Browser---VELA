# 08 — AI Intelligence Core

## Architecture

```
Renderer                          Main                         Models
────────                          ────                         ──────
AI surfaces (orb, console,   ──▶  IntelligenceCore         ──▶ Cloud: Anthropic API
inline actions)                   ├─ ContextAssembler          (claude-fable-5 for agentic,
     ▲                            ├─ PrivacyRouter              claude-haiku-4-5 for ambient)
     └── streamed tokens ◀──      ├─ AmbientScheduler       ──▶ Local: node-llama-cpp small
         via IPC events           └─ ToolExecutor              model for sensitive scopes (M4)
```

The AI lives in the **main process** (`IntelligenceCore`), not the renderer: it needs tab
contents, history, storage, and the network — and API keys must never enter the renderer.
Renderer AI surfaces are thin views over streamed IPC events.

## Context assembly

`ContextAssembler` builds scoped context on demand:
- **Current tab**: readability-extracted text (`webContents.executeJavaScript` with a bundled
  extractor), plus optional `capturePage` screenshot for Screen Understanding (vision input).
- **Open tabs / history / bookmarks / downloads**: titles + URLs + summaries from storage.
- **Selected text**: pushed from the page on selection via injected extractor.
- Context is assembled *per request*, size-budgeted, and logged to the privacy dashboard —
  the user can always see exactly what was sent.

## PrivacyRouter (on-device fallback)

Every request carries a sensitivity classification:
- Origin matchlist (banking, health, .gov) + user-marked private workspaces → **local route**.
- Local route (M4): small on-device model via node-llama-cpp; until then, sensitive scopes get
  a "local model not yet available" refusal rather than silently going to cloud. **Never
  degrade privacy silently.**
- The orb broadcasts the active route: aurora glow = cloud, ice-white core = local, rose =
  request refused/private.

## Ambient layer (M3+)

`AmbientScheduler` runs low-priority jobs on idle: embedding new pages (for Tab Gravity + zombie
detection), duplicate detection (cosine > 0.92 → compost suggestion), rhythm learning (hour-of-
week tab-open histogram → predictive surfacing). All ambient output is *suggestion-shaped* —
a soft ripple on the orb, never a modal. One dismissal mutes that suggestion class for a week:
**assists, never interrupts, and learns from being ignored.**

## Agentic browsing (M5)

Agent runs against a dedicated hidden `WebContentsView` with a visible "glass trail" panel
streaming each step (thought → action → screenshot). Hard rules: user confirmation before any
form submission with payment/credential fields; interruptible at every step; agent session is
its own partition (no cookies shared with the user's session until the user approves).

## Orb state machine

`idle(breathing, ambient-tinted)` → `listening(waveform ripple)` → `thinking(amber, particle
orbit)` → `speaking/streaming(aurora pulse)` → `done(emerald flash, decay to idle)`.
States are pushed as events; the orb shader lerps between palettes — no hard cuts.

## API surface (shared/ipc.ts, M2)

`ai:ask {prompt, scope}` → streamed `ai:token` events; `ai:action {type: summarize|translate|
explain|rewrite, target}`; `ai:orbState` push. Keys stored via `safeStorage` (OS keychain-backed),
entered in Settings, never written to config files in plaintext.
