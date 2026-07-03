import { afterAll, beforeAll, expect, test } from 'vitest'
import { _electron, type ElectronApplication, type Page } from 'playwright-core'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * The regression gate for Multiverse switching (this broke once already):
 * open the selector, switch to Terminal, confirm tabs persisted, switch
 * back — including via shortcuts forwarded from inside a page.
 * Requires a production build: `npm run build` first (npm run test:e2e does).
 */

let app: ElectronApplication
let ui: Page
let userData: string

const SELECTOR = '[aria-label="Multiverse — choose a reality"]'
const TERMINAL_SHELL = '[aria-label="Command line — enter a URL or search"]'
const AETHER_HOME = '[aria-label="Search the web or enter an address"]'
const GALAXY = '[aria-label="Galaxy — your worlds"]'
const PRIME_PLANET = '[aria-label^="Enter Prime"]'
const BREADCRUMB = '[aria-label="return to galaxy"]'

beforeAll(async () => {
  userData = mkdtempSync(join(tmpdir(), 'vela-e2e-'))
  app = await _electron.launch({
    args: ['out/main/index.js'],
    env: { ...process.env, VELA_USER_DATA: userData, VELA_DEBUG_INPUT: '1' }
  })
  ui = await app.firstWindow()
  await ui.waitForLoadState('domcontentloaded')
  // Skip the launch sequence; boot lands in the galaxy overview.
  await ui.waitForTimeout(700)
  await ui.keyboard.press('Escape')
  await ui.locator(GALAXY).waitFor({ state: 'visible', timeout: 15000 })
  // Descend into the Prime world — the home surface lives inside it.
  await ui.locator(PRIME_PLANET).click()
  await ui.locator(AETHER_HOME).waitFor({ state: 'visible', timeout: 15000 })
}, 60000)

afterAll(async () => {
  await app?.close()
  rmSync(userData, { recursive: true, force: true })
})

test('multiverse round-trip preserves the tab session', { timeout: 60000 }, async () => {
  // Open two tabs (about:blank — no network dependency).
  await ui.evaluate(() => window.vela.tabs.create({ url: 'about:blank', activate: true }))
  await ui.evaluate(() => window.vela.tabs.create({ url: 'about:blank', activate: true }))
  await expect
    .poll(() => ui.evaluate(() => window.vela.tabs.list().then((t) => t.length)))
    .toBe(2)

  // ⌘⇧M opens the selector.
  await ui.keyboard.press('Meta+Shift+M')
  await ui.locator(SELECTOR).waitFor({ state: 'visible', timeout: 5000 })

  // Enter Terminal; the shell must mount and still hold both tabs.
  await ui.locator('[aria-label="Enter Terminal"]').click()
  await ui.locator(TERMINAL_SHELL).waitFor({ state: 'visible', timeout: 5000 })
  expect(await ui.evaluate(() => window.vela.tabs.list().then((t) => t.length))).toBe(2)

  // Round trip back to Aether — keyboard-only (arrows + Enter).
  await ui.keyboard.press('Meta+Shift+M')
  await ui.locator(SELECTOR).waitFor({ state: 'visible', timeout: 5000 })
  await ui.keyboard.press('ArrowLeft')
  await ui.keyboard.press('Enter')
  await ui.locator(TERMINAL_SHELL).waitFor({ state: 'hidden', timeout: 5000 })
  // Not enough that Terminal left — Aether must actually come back.
  await ui
    .locator(`${GALAXY}, ${BREADCRUMB}`)
    .first()
    .waitFor({ state: 'visible', timeout: 8000 })
  expect(await ui.evaluate(() => window.vela.tabs.list().then((t) => t.length))).toBe(2)
})

test('shortcuts forwarded from inside a page reach VELA', { timeout: 60000 }, async () => {
  // Synthesize ⌘⇧M through the tab's real input pipeline (before-input-event).
  await ui.evaluate(() => window.velaDebug.dispatchKey('m', ['cmd', 'shift']))
  await ui.locator(SELECTOR).waitFor({ state: 'visible', timeout: 5000 })
  await ui.keyboard.press('Escape')
  await ui.locator(SELECTOR).waitFor({ state: 'hidden', timeout: 5000 })

  // ⌘W from inside the page closes the active tab.
  const before: number = await ui.evaluate(() => window.vela.tabs.list().then((t) => t.length))
  await ui.evaluate(() => window.velaDebug.dispatchKey('w', ['cmd']))
  await expect
    .poll(() => ui.evaluate(() => window.vela.tabs.list().then((t) => t.length)))
    .toBe(before - 1)
})

test('nested realities: galaxy round-trip keeps the session', { timeout: 60000 }, async () => {
  // Esc pulls back out of the world to the galaxy (page detaches, tab lives).
  const tabsBefore: number = await ui.evaluate(() =>
    window.vela.tabs.list().then((t) => t.length)
  )
  await ui.keyboard.press('Escape')
  await ui.locator(GALAXY).waitFor({ state: 'visible', timeout: 5000 })

  // The Prime planet reports its tabs in its label.
  const label = await ui.locator(PRIME_PLANET).getAttribute('aria-label')
  expect(label).toContain(`${tabsBefore} tab`)

  // Descend again: breadcrumb is present, session intact.
  await ui.locator(PRIME_PLANET).click()
  await ui.locator(BREADCRUMB).waitFor({ state: 'visible', timeout: 5000 })
  expect(await ui.evaluate(() => window.vela.tabs.list().then((t) => t.length))).toBe(tabsBefore)
})

declare global {
  interface Window {
    readonly velaDebug: {
      dispatchKey(key: string, modifiers: readonly string[]): Promise<void>
    }
  }
}
