# VELA — Beyond Browsing

A spatial operating layer for the internet. The web as matter that exists in space, reacts to
light, has weight, and remembers you.

## Status: Milestone 1 — The Reveal

The first-impression build: launch sequence, Deep Space environment, Living Glass design system,
universal search, real sandboxed browsing, floating tab cards, the orb.

## Run it

```bash
npm install
npm run dev        # launch VELA in development
npm run typecheck  # strict TS across all three process domains
npm test           # unit tests
npm run build      # production build
```

## Architecture

Read the design documents first — implementation follows them, not the other way around:

| Doc | Covers |
|-----|--------|
| [01](docs/01-folder-structure.md) | Folder structure & process boundaries |
| [02](docs/02-system-architecture.md) | Three-layer compositor, IPC contract, data flow |
| [03](docs/03-design-system.md) | Color, typography, materials, elevation |
| [04](docs/04-component-library.md) | UI component library |
| [05](docs/05-motion-system.md) | Springs, launch choreography, camera model |
| [06](docs/06-state-management.md) | Store topology, mirror pattern |
| [07](docs/07-browser-integration.md) | WebContentsView tabs, sleep/wake, previews |
| [08](docs/08-ai-integration.md) | Intelligence Core, PrivacyRouter, the orb |
| [09](docs/09-rendering-engine.md) | R3F scene, GLSL, post chain, GPU budget |
| [10](docs/10-performance.md) | 120fps targets, three render loops |
| [11](docs/11-accessibility.md) | Keyboard-first, reduced motion, screen readers |
| [12](docs/12-security.md) | Sandboxing, IPC validation, privacy |
| [13](docs/13-roadmap.md) | Milestones M1–M5 |

## Keyboard

`⌘K` Neural Console · `⌘L`/`⌘T` search · `⌘W` close tab · `⌃Tab` cycle tabs · `Esc` dismiss ·
any key skips the launch sequence
