import { Check, Monitor, Moon, Sun, Trash2, Palette, Star, Circle, CircleDot, CircleDashed } from 'lucide-react'
import { useSyncExternalStore, type CSSProperties } from 'react'
import { confirmAction } from '../signals'
import { WorkspaceBrand } from '../components/brand'
import type { Prefs } from '../core'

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
const media = matchMedia('(prefers-color-scheme: light)')
const subscribe = (f: () => void) => {
  media.addEventListener('change', f)
  return () => media.removeEventListener('change', f)
}
export function useMode(mode: Prefs['mode']): Mode {
  const light = useSyncExternalStore(subscribe, () => media.matches)
  return mode === 'system' ? (light ? 'light' : 'dark') : mode
}
export function ModePicker({
  value,
  change,
}: {
  value: Prefs['mode']
  change: (v: Prefs['mode']) => void
}) {
  return (
    <div className="mode-choice">
      {(['system', 'light', 'dark'] as const).map((mode) => {
        const Icon = { system: Monitor, light: Sun, dark: Moon }[mode]
        return (
          <button type="button" aria-pressed={value === mode} key={mode} onClick={() => change(mode)}>
            <Icon />
            {mode[0].toUpperCase() + mode.slice(1)}
          </button>
        )
      })}
    </div>
  )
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
const palettes: Record<string, [string, string, string, string]> = {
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
const names = Object.keys(labels)
function mix(a: string, b: string, amount: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - amount) + parseInt(b.slice(i, i + 2), 16) * amount,
        )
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
export function Range({
  label,
  value,
  change,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
}: {
  label: string
  value: number
  change: (n: number) => void
  min?: number
  max?: number
  step?: number
  unit?: string
}) {
  return (
    <label>
      <span className="line">
        {label}
        <small>{value}{unit}</small>
      </span>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  )
}
const finishes = [
  ['Clear', CircleDashed, 12, 12],
  ['Frosted', CircleDot, 30, 34],
  ['Solid', Circle, 0, 100],
] as const

type Surface = Pick<Prefs, 'glassBlur' | 'glassOpacity'>
function surfaceStyle(p: Prefs) {
  return {
    '--pane-opacity': p.glassOpacity + '%',
    '--pane-blur': p.glassBlur + 'px',
    '--art-opacity': p.backdropOpacity / 100,
  } as CSSProperties
}

export function SurfacePicker({ p, edit }: { p: Surface; edit: (v: Partial<Surface>) => void }) {
  return (
    <div className="surface-picker stack">
      <div className="theme-heading">
        <h3>Surface finish</h3>
        <div className="mode-choice" role="group" aria-label="Surface finish">
          {finishes.map(([name, Icon, glassBlur, glassOpacity]) => (
            <button
              key={name}
              type="button"
              aria-pressed={p.glassBlur === glassBlur && p.glassOpacity === glassOpacity}
              onClick={() => edit({ glassBlur, glassOpacity })}
            >
              <Icon /> {name}
            </button>
          ))}
        </div>
      </div>
      <div className="pair">
        <Range
          label="Blur"
          unit="px"
          max={48}
          value={p.glassBlur}
          change={(glassBlur) => edit({ glassBlur })}
        />
        <Range
          label="Panel opacity"
          unit="%"
          value={p.glassOpacity}
          change={(glassOpacity) => edit({ glassOpacity })}
        />
      </div>
    </div>
  )
}

export function ThemePicker({ p, edit }: { p: Prefs; edit: (v: Partial<Prefs>) => void }) {
  const mode = useMode(p.mode),
    active = selectedTheme(p)
  const colors = { ...colorsFor('Aurel', mode), ...p[mode] }
  const style = Object.fromEntries(Object.entries(colors).map(([k, v]) => ['--' + k, v])) as CSSProperties
  return (
    <div className="panel full themes-panel">
      <div className="theme-heading">
        <h3>Appearance</h3>
        <span className="desc">
          {p.mode === 'system' ? 'System · ' : ''}
          {mode === 'dark' ? 'Dark' : 'Light'}
        </span>
      </div>
      <ModePicker value={p.mode} change={(mode) => edit({ mode })} />
      <SurfacePicker p={p} edit={edit} />
      <div
        className="theme-sample"
        data-mode={mode}
        style={{ ...style, ...surfaceStyle(p), borderRadius: p.radius * 1.4 }}
      >
        <div>
          <span className="theme-label">
            <Palette />
            Preview
          </span>
          <WorkspaceBrand name={p.name} logo={p.logo} />
          <span>{p.labels.items || 'My bucket list'}</span>
        </div>
        <span className="preview-action" style={{ borderRadius: 2 * p.buttonRadius }}>
          <Star />
          {p.labels.starred || 'Starred'}
        </span>
      </div>
      <div className="theme-heading">
        <h3>Color themes</h3>
        <span className="desc">{active || 'Custom'}</span>
      </div>
      <div className="theme-grid">
        {Object.keys(palettes).map((name) => {
          const swatch = colorsFor(name, mode)
          return (
            <button
              aria-pressed={active === name}
              key={name}
              onClick={() => {
                if (name === active) return
                edit(
                  name === 'Aurel'
                    ? { dark: {}, light: {} }
                    : { dark: colorsFor(name, 'dark'), light: colorsFor(name, 'light') },
                )
              }}
            >
              <span className="samples">
                {['background', 'card', 'border', 'muted', 'primary'].map((k) => (
                  <i key={k} style={{ background: swatch[k] }} />
                ))}
              </span>
              <span>
                {name}
                {active === name && <Check />}
              </span>
            </button>
          )
        })}
      </div>
      <p className="desc">Each theme has a light and dark palette. Save changes to apply both.</p>
      {p.palettes.length > 0 && (
        <>
          <h3>Saved palettes</h3>
          <div className="presets">
            {p.palettes.map((preset, i) => (
              <div key={i} className="tools">
                <button className="palette" onClick={() => edit({ [mode]: preset.colors })}>
                  <span>
                    {names.slice(0, 7).map((k) => (
                      <i key={k} style={{ background: preset.colors[k] }} />
                    ))}
                  </span>
                  {preset.name}
                </button>
                <button
                  className="icon"
                  aria-label={'Remove ' + preset.name}
                  onClick={async () => {
                    if (
                      await confirmAction(
                        'Remove palette?',
                        '“' +
                          preset.name +
                          '” will be removed when you save changes. Your current colors will stay the same.',
                        'Remove palette',
                        true,
                      )
                    )
                      edit({ palettes: p.palettes.filter((_, n) => n !== i) })
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
