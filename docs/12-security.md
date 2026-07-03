# 12 — Security & Privacy Plan

## Threat model, briefly

The renderer displays arbitrary hostile web content. Assume any WebContentsView is compromised;
assume the VELA UI renderer could be compromised via a supply-chain bug. Design so that neither
can reach the user's machine or secrets.

## Process hardening (M1 ✓)

| Surface | Policy |
|---------|--------|
| Tab views | `sandbox: true`, `contextIsolation: true`, **no preload**, `nodeIntegration: false` |
| UI renderer | same sandbox posture + minimal frozen preload bridge |
| Preload | `contextBridge` only; exposes named async functions, never `ipcRenderer`, never Node objects |
| IPC | every handler validates sender (`senderFrame` is our UI frame) and payload shape at the boundary; malformed → rejected + logged |
| Navigation | scheme allowlist (`https/http/about`); `file:`, `javascript:`, `data:` navigation rejected in tab views |
| `will-navigate` / `setWindowOpenHandler` | UI window may never navigate; tab popups become VELA tabs |
| Permissions | `setPermissionRequestHandler`: deny-by-default; geolocation/camera/mic/notifications prompt the user through VELA's own consent UI, persisted per-origin |
| CSP (UI renderer) | `default-src 'self'`; no remote code, ever |
| Misc | `app.enableSandbox()`, single-instance lock, `webSecurity` untouched (on), no `allowRunningInsecureContent` |

## Secrets

- API keys + credentials via Electron `safeStorage` (Keychain-backed on macOS); ciphertext at
  rest, plaintext only in main-process memory.
- Password manager (M4): vault encrypted with a key derived (Argon2id) from the user passphrase,
  stored via safeStorage; autofill happens by main-process injection with per-origin match —
  the UI renderer never sees credentials.

## Privacy

- **Privacy dashboard** (M3): every AI request logs {timestamp, scope, route(cloud/local),
  context size}; blocked-tracker counts per origin.
- **Tracker blocking** (M2): EasyList/EasyPrivacy via `webRequest` on the tab session partition.
- **Incognito**: ephemeral `session.fromPartition` (in-memory), rose-tinted environment, no
  history/storage writes, AI defaults to refuse-or-local (doc 08).
- **On-device AI routing** for sensitive origins — see doc 08. Never silently degrade.
- No telemetry in M1–M3. If ever added: opt-in, in-product data viewer, aggregate-only.

## Safe browsing

Navigation checked against a locally-synced blocklist (no per-URL phoning home). Interstitial
warning page on match, user can proceed explicitly.

## Update integrity (packaging milestone)

Signed + notarized builds; electron-updater over HTTPS with signature verification; deps pinned
via lockfile, `npm audit` in CI, Renovate for patch cadence.
