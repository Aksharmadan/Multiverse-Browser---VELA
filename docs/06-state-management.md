# 06 — State Management

## Principles

1. **Main process owns facts; renderer owns feelings.** Tab lifecycle, navigation, persistence
   live in main. Animation state, launch phase, hover, selection live in the renderer. The
   renderer never guesses at main-process truth — it mirrors it via push events.
2. **Zustand for domain state, TanStack Query for persisted collections, local state for
   ephemera.** No Redux, no context-as-store.
3. **Selector discipline.** Components subscribe to the narrowest slice
   (`useTabStore(s => s.activeTabId)`), never whole stores. High-frequency values (pointer,
   scroll, FPS) bypass React entirely — they live in refs/`useMotionValue` and are consumed by
   the WebGL loop and CSS variables directly. React re-renders are for *state changes*, not
   *motion frames*.

## Stores

| Store | Owns | Persisted? |
|-------|------|-----------|
| `ui-store` | launch phase, focus mode, console open, active theme, reduced-motion, sidebar state | theme + prefs → settings |
| `tab-store` | tab list mirror, active tab, snapshots, sleep states | session restored by main |
| `search-store` | query, result groups, selection index | no |
| `ai-store` (M2) | conversation, orb state, context scope | conversation → storage |
| `workspace-store` (M3) | spatial layout, card positions, project planets | yes |

## Mirror pattern (tabs)

```
renderer action           main process                    renderer reaction
─────────────────         ─────────────────────           ─────────────────
openTab(url)      ──IPC──▶ TabManager.create()
                           └─ pushes TabsUpdated ──event──▶ tabStore.applySnapshot()
activateTab(id)   ──IPC──▶ attach view + bounds
                           └─ pushes TabsUpdated ──event──▶ store + camera react
```

The store's `applySnapshot` is the *only* writer for mirrored fields — optimistic UI is allowed
only for latency-visible actions (card appears instantly with a "materializing" state, reconciled
on the first push event).

## TanStack Query

Bookmarks, history, downloads, settings are server-state-shaped (main = server). Queries key off
IPC channels (`['bookmarks']`), mutations invalidate. This buys caching, optimistic updates, and
loading states without hand-rolling.

## Persistence

`StorageAdapter` interface in main: `get/set/delete/list` over namespaced JSON documents.
M1 ships `JsonStorage` (atomic write-rename, debounced). M2 swaps in `SqliteStorage`
(better-sqlite3, WAL mode) behind the same interface — history search and embeddings need real
indexes. Nothing above the interface changes.

## Rules

- No store imports another store's hooks; cross-domain reads use `store.getState()` inside
  actions, keeping reactivity graphs shallow.
- Every store action is named for intent (`composeTab`, not `setTabArray`).
- Stores are plain TS modules — testable without React.
