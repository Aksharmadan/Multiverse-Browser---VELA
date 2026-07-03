# 13 — Development Roadmap

Each milestone ships production-ready, documented, tested code. A milestone is done when its
demo script runs flawlessly, keyboard-only, on an M1 Air at 60fps+.

## M1 — The Reveal (this milestone)
The first-impression build: open it and something feels different within 2 seconds.
- Security-hardened Electron shell (doc 12 M1 items), frameless vibrancy window
- Three-layer compositor: Deep Space environment (starfield + nebula + post chain), DOM glass
  UI, WebContentsView tabs
- Launch sequence (particles → wordmark → light → workspace)
- Design system: tokens, Living Glass, GlowButton, cursor aura, motion vocabulary
- Universal search (URL/search classification) + Neural Console (⌘K) with Tabs/Commands columns
- Floating tab cards with live previews, create/activate/close, camera reaction
- Sidebar rail, AI orb (visual states only), reduced-motion support, core keyboard map
- Typecheck + build green; unit tests for URL classifier, stores, IPC contract

## M2 — A Real Browser
- SQLite storage adapter (FTS5 history search), session restore, sleep/wake system with
  sleeping-orb visualization
- Bookmarks (Time Capsule snapshots), History timeline v1, Downloads vault v1
- AI Intelligence Core v1: Anthropic API via main process, streamed summarize/explain/translate
  on current tab, orb state machine live, safeStorage keys
- Tracker blocking, incognito, per-origin permission prompts
- Settings control room v1; sound design v1 (startup chime + interface sounds, optional)

## M3 — The Spatial Canvas
- Infinite zoomable workspace: projects as planets, tabs as positioned cards, drag with
  momentum, Rapier physics, Tab Gravity (embeddings), zombie/duplicate composting
- Focus mode (DoF + soundscape + vignette), theme environments 2–5 (Aurora, Rain, Ocean,
  Minimal Gradient) with volumetric effects
- Cinematic history timeline (scrubbing), privacy dashboard
- Ambient intelligence: predictive surfacing v1, workspace suggestions
- Perf CI gate; Playwright e2e suite

## M4 — Depth
- On-device model route (node-llama-cpp) + PrivacyRouter enforcement
- Encrypted password manager; Module marketplace shell (3D artifact previews)
- Multi-monitor continuity; HRTF spatial audio; remaining theme environments
- Rust N-API modules where profiling justifies; WebGPU flag

## M5 — Beyond
- Agentic browsing with glass-trail UI and hard confirmation gates
- Collaborative spaces (co-browse presence, shared planets) via CRDT sync service
- Cross-device handoff; voice ("Hey Vela") with on-device wake word
- Signed/notarized distribution, auto-update, public beta

## Definition of done (every milestone)
Strict TS zero-`any` · unit tests for logic · keyboard walkthrough · reduced-motion parity ·
GPU/RAM budgets met · docs updated · no visual regressions on the demo script.
