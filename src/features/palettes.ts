import type { Prefs } from '../shared'
export type Mode = 'light' | 'dark'
type Colors = Record<string, string>
export const labels: Record<string, string> = {
  background: 'Canvas',
  surface: 'Sidebar',
  card: 'Cards',
  border: 'Borders',
  text: 'Text',
  muted: 'Muted text',
  primary: 'Button fill',
  'on-primary': 'Button text',
  secondary: 'Secondary',
  accent: 'Hover',
  active: 'Selected',
  progress: 'Progress',
  icon: 'Icons',
}
// Both variants use the same identity. Switching modes never replaces the theme.
const neutral = {
  dark: [
    '#070707',
    '#101010',
    '#191919',
    '#272727',
    '#f7f7f7',
    '#c3c4cb',
    '#fafafa',
    '#090909',
    '#d9dae0',
    '#d9d9d9',
    '#242424',
  ],
  light: [
    '#ffffff',
    '#f7f7f7',
    '#f1f1f1',
    '#e2e2e2',
    '#131313',
    '#51525b',
    '#111111',
    '#ffffff',
    '#34343c',
    '#313131',
    '#e7e7e7',
  ],
}
export const palettes: Record<string, [string, string, string, string]> = {
  Aurel: ['#070707', '#fafafa', '#ffffff', '#111111'],
  Graphite: ['#121315', '#c9ced7', '#f7f8fa', '#424a57'],
  Blueberry: ['#090c16', '#9ab6ff', '#f7f9ff', '#3655b6'],
  Iris: ['#110f19', '#c3a7ff', '#fbf9ff', '#6948b8'],
  Lilac: ['#161219', '#efbafa', '#fff9ff', '#854296'],
  Rose: ['#160f12', '#ffa4bd', '#fff8fa', '#a82f59'],
  Crimson: ['#100b0c', '#ff797d', '#fff7f6', '#ac2038'],
  Ember: ['#15100e', '#ffad78', '#fff9f4', '#a64916'],
  Amber: ['#14110d', '#f2c575', '#fffbf4', '#885714'],
  Dune: ['#141311', '#ddc9ac', '#fbf9f5', '#735c40'],
  Alpine: ['#0c1215', '#83d4f4', '#f6fbff', '#106483'],
  Lagoon: ['#091416', '#66ded4', '#f4fcfb', '#006c67'],
  Fern: ['#10140e', '#b4d69a', '#fafcf6', '#446728'],
  Citron: ['#0d0e09', '#dbe975', '#fcfdf3', '#596700'],
}
export const names = Object.keys(labels)
function mix(a: string, b: string, amount: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - amount) + parseInt(b.slice(i, i + 2), 16) * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
export function colorsFor(name: string, mode: Mode): Colors {
  const d = mode === 'dark',
    variant = palettes[name]
  const bg = variant[d ? 0 : 2],
    accent = variant[d ? 1 : 3],
    fg = d ? '#fafafa' : '#151515'
  if (name === 'Aurel')
    return Object.fromEntries(
      names.map((k, i) => [k, neutral[mode][i] || neutral[mode][k === 'icon' ? 5 : 6]]),
    )
  return {
    background: bg,
    surface: mix(bg, fg, 0.04),
    card: mix(bg, fg, 0.075),
    border: mix(bg, fg, 0.14),
    text: fg,
    muted: mix(bg, fg, 0.66),
    primary: accent,
    'on-primary': d ? '#101010' : '#ffffff',
    secondary: mix(bg, fg, 0.76),
    accent: mix(accent, fg, 0.1),
    active: mix(bg, accent, 0.15),
    progress: accent,
    icon: mix(accent, fg, 0.26),
  }
}
export function selectedTheme(p: Prefs) {
  return Object.keys(palettes).find((name) =>
    (['dark', 'light'] as const).every((m) => {
      const target = colorsFor(name, m),
        current = { ...colorsFor('Aurel', m), ...p[m] }
      return names.every((k) => current[k].toLowerCase() === target[k].toLowerCase())
    }),
  )
}

// Derive the glass color from the saved canvas so button-only overrides stay independent.
export function atmosphere(colors: Colors, mode: Mode) {
  const { background, primary } = colors
  const preset = Object.values(palettes).find((v) => v[mode === 'dark' ? 0 : 2] === background)
  const tint = preset?.[mode === 'dark' ? 1 : 3] ?? background
  const rgb = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16))
  const spread = Math.max(...rgb) - Math.min(...rgb)
  const chroma = spread
    ? '#' +
      rgb
        .map((c) =>
          Math.round(((c - Math.min(...rgb)) / spread) * 255)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    : primary
  const glow = mix(tint, chroma, Math.min(0.72, spread / 95))
  return {
    glow,
    haze: mix(background, glow, mode === 'dark' ? 0.22 : 0.16),
    veil: mix(background, glow, mode === 'dark' ? 0.08 : 0.06),
    tint: spread > 0 ? '1' : '0',
  }
}
