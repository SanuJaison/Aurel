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
function original(name: string, mode: Mode): Colors {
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
// Base pigments stay the same across modes. Surfaces, ink and selections
// use different shades so that light mode retains the palette's identity.
const tones: Record<string, [string, string]> = {
  Graphite: ['#63768e', '#38455b'],
  Blueberry: ['#2759e8', '#6625d1'],
  Iris: ['#7537e4', '#4331be'],
  Lilac: ['#bb47d6', '#7849cd'],
  Rose: ['#e73879', '#a12063'],
  Crimson: ['#e32041', '#ae2023'],
  Ember: ['#ed5c20', '#c62d19'],
  Amber: ['#f2940c', '#b75c05'],
  Dune: ['#c29056', '#92603e'],
  Alpine: ['#009adc', '#1452bd'],
  Lagoon: ['#00a99b', '#007fa4'],
  Fern: ['#519535', '#0a7960'],
  Citron: ['#b0bf09', '#6c9b17'],
}
export function colorsFor(name: string, mode: Mode): Colors {
  const base = original(name, mode)
  if (name === 'Aurel') return base
  const dark = mode === 'dark',
    [hue, deep] = tones[name]
  const canvas = mix(base.background, hue, dark ? 0.095 : 0.19)
  const white = '#ffffff',
    ink = mix('#101018', deep, 0.22)
  const text = dark ? mix(white, hue, 0.045) : ink
  const active = mix(canvas, hue, dark ? 0.51 : 0.42)
  return {
    ...base,
    background: canvas,
    surface: dark ? mix(canvas, deep, 0.17) : mix(white, hue, 0.16),
    card: dark ? mix(canvas, hue, 0.13) : mix(white, hue, 0.105),
    border: mix(canvas, base.primary, dark ? 0.38 : 0.33),
    text,
    muted: mix(canvas, text, dark ? 0.78 : 0.81),
    secondary: mix(text, base.primary, 0.29),
    accent: mix(base.primary, hue, 0.22),
    active,
    icon: mix(base.primary, text, 0.15),
  }
}
function matches(values: Colors, target: Colors) {
  return names.every((k) => values[k]?.toLowerCase() === target[k].toLowerCase())
}
// Upgrade exact old presets at display time. Preserve every hand-edited palette.
export function resolved(values: Colors, mode: Mode): Colors {
  const old = Object.keys(tones).find((name) => matches(values, original(name, mode)))
  return old ? colorsFor(old, mode) : { ...colorsFor('Aurel', mode), ...values }
}
export function selectedTheme(p: Prefs) {
  const light = resolved(p.light, 'light'),
    dark = resolved(p.dark, 'dark')
  return Object.keys(palettes).find(
    (name) => matches(light, colorsFor(name, 'light')) && matches(dark, colorsFor(name, 'dark')),
  )
}
export function atmosphere(colors: Colors, mode: Mode) {
  const dark = mode === 'dark'
  const preset = Object.keys(tones).find((key) => colorsFor(key, mode).background === colors.background)
  const neutral = colors.background === colorsFor('Aurel', mode).background
  const [glow, deep] = preset ? tones[preset] : [colors.background, colors.surface]
  const haze = mix(colors.background, glow, dark ? 0.34 : 0.28)
  const veil = mix(colors.background, deep, dark ? 0.2 : 0.13)
  return {
    glow,
    deep,
    haze,
    veil,
    tint: neutral ? '0' : '1',
    highlight: mix(colors.active, colors.accent, dark ? 0.12 : 0.08),
    lowlight: mix(colors.active, colors.surface, dark ? 0.36 : 0.32),
    hoverfill: mix(colors.surface, colors.accent, dark ? 0.19 : 0.14),
  }
}
