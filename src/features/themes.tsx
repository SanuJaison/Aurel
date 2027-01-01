import { DesignPicker, designVariables } from './design'
import { resolved } from './palettes'
import {
  Check,
  Monitor,
  Moon,
  Sun,
  Trash2,
  Palette,
  Star,
  Circle,
  CircleDot,
  CircleDashed,
} from 'lucide-react'
import { useSyncExternalStore, type CSSProperties } from 'react'
import { confirmAction } from '../signals'
import { WorkspaceBrand } from '../components/brand'
import type { Prefs } from '../core'

import { labels, names, palettes, colorsFor, selectedTheme, atmosphere, type Mode } from './palettes'
export { colorsFor, labels, selectedTheme, type Mode } from './palettes'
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
        <small>
          {value}
          {unit}
        </small>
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
        <h3>Glass finish</h3>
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
  const colors = resolved(p[mode], mode)
  const style = Object.fromEntries(
    Object.entries({ ...colors, ...atmosphere(colors, mode), ...designVariables(p) }).map(([k, v]) => [
      '--' + k,
      v,
    ]),
  ) as CSSProperties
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
      <DesignPicker p={p} edit={edit} />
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
                {['background', 'card', 'active', 'accent', 'primary'].map((k) => (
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
