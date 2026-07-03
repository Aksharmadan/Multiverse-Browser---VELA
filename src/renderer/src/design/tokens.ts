/**
 * Design tokens mirrored for WebGL — shaders can't read CSS custom properties
 * (doc 03). Any change here must be reflected in styles/global.css.
 */

export const palette = {
  black: '#050507',
  graphite: '#101014',
  charcoal: '#1a1a21',
  white: '#f4f4f6',
  mist: '#8a8a96',
  ice: '#a5d8ff',
  electric: '#3b82f6',
  aurora: '#a78bfa',
  emerald: '#34d399',
  rose: '#fda4af',
  amber: '#fbbf24'
} as const

/** Parallax coefficients per z-layer (doc 03). Multiplied by pointer offset px. */
export const parallax = {
  workspace: 14,
  chrome: 7,
  overlay: 3
} as const

/** Orb palettes per state (doc 08): [coreColor, rimColor]. */
export const orbPalettes = {
  idle: [palette.ice, palette.electric],
  listening: [palette.ice, palette.aurora],
  thinking: [palette.amber, palette.aurora],
  speaking: [palette.aurora, palette.electric],
  done: [palette.emerald, palette.ice]
} as const
