# 11 — Accessibility Plan

A spatial browser that only works with a mouse and perfect vision is a failed design. The DOM
layer (doc 02) is our accessibility backbone — everything interactive is real DOM with a real
accessibility tree. WebGL is decorative; nothing *only* exists in WebGL except ambience.

## Keyboard-first

Complete map (M1 subset ✓):

| Keys | Action |
|------|--------|
| ⌘K ✓ | Neural Console (all commands reachable from here — the console IS the keyboard UI) |
| ⌘L ✓ | Focus universal search |
| ⌘T ✓ / ⌘W ✓ | New tab / close tab |
| ⌃Tab / ⌃⇧Tab ✓ | Cycle tabs (visual carousel with focus announcement) |
| ⌘1–9 | Jump to tab N |
| ⌘⇧F | Focus mode |
| ⌘, | Settings |
| Tab / ⇧Tab ✓ | Full traversal; visible `--vela-ice` focus ring, never suppressed |
| Esc ✓ | Close topmost surface, always |

Focus is trapped in overlays, restored on close. Roving tabindex in the tab field (arrow keys
move between cards).

## Reduced motion

OS `prefers-reduced-motion` ∪ user setting → `uiStore.reducedMotion`, enforced centrally in the
motion tokens (doc 05): springs → fades, launch → crossfade, parallax/breathing/particles → off.
The app is fully usable and still beautiful — stillness is also a material.

## Screen readers

- Semantic landmarks: `nav` (sidebar), `main` (content), `search`, `dialog` (console/overlays).
- Tab cards are a `listbox` of `option`s with `aria-selected`; state changes (loading, sleeping,
  waking) announced via a polite `aria-live` region.
- The WebGL canvas is `aria-hidden`. The orb's DOM host carries the AI button semantics and
  announces orb state changes ("Vela is thinking…").
- Live previews carry alt text = page title.

## Vision

- High-contrast mode: glass materials swap to opaque `--vela-graphite` with 3:1 borders; text
  contrast ≥ 7:1 (already true on the base palette: `#F4F4F6` on `#050507` ≈ 18:1).
- Color-blindness: state is never color-alone — orb states also differ in *motion signature*
  (thinking = orbit, done = single pulse) and iconography; toggles have position + icon.
- Font scaling: root `rem` multiplier 0.85–1.6 in settings; layouts are rem-based and tested at
  extremes.

## Testing

axe-core in component tests; manual VoiceOver pass per milestone; keyboard-only walkthrough is
part of every feature's definition-of-done.
