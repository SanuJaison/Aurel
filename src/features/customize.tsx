import { designVariables } from './design'
import { atmosphere, resolved } from './palettes'
import { useState, useLayoutEffect, useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { ThemePicker, colorsFor, useMode, labels, Range } from './themes'
import { FeedbackSettings } from './feedback-settings'
import { WorkspaceBrand } from '../components/brand'
import { confirmAction } from '../signals'
import { Modal } from '../components/ui'
import { RotateCcw, Eye, EyeOff, Plus } from 'lucide-react'
import {
  useSpace,
  useUI,
  emptyPrefs,
  sorted,
  sorts,
  widgets,
  routes,
  notify,
  message,
  pathFor,
  privateFile,
  useAssets,
  type Prefs,
} from '../core'
import { Icons, Library, Picture, navIcons } from '../components/library'
import { Color, Select, Sortable, Tags } from '../components/ui'

const sections = ['Appearance', 'Typography', 'Layout', 'Navigation', 'Feedback', 'Options']
export function useAppearance(p: Prefs) {
  const mode = useMode(p.mode)
  useLayoutEffect(() => {
    document.title = p.name.trim() || 'Aurel'
    return () => {
      document.title = 'Aurel'
    }
  }, [p.name])
  useLayoutEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel=icon]')!
    let active = true
    let url = ''
    if (p.logo)
      void privateFile(p.logo)
        .then((blob) => {
          if (!active) return
          url = URL.createObjectURL(blob)
          icon.href = url
        })
        .catch(() => {})
    return () => {
      active = false
      icon.href = '/favicon/favicon.svg'
      if (url) URL.revokeObjectURL(url)
    }
  }, [p.logo])
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = mode
    root.dataset.motion = p.motion
    root.dataset.smooth = String(p.smooth)
    const custom =
      Object.keys(p[mode]).length === Object.keys(labels).length ? resolved(p[mode], mode) : p[mode]
    const values: Record<string, string> = {
      ...designVariables(p),
      ...atmosphere({ ...colorsFor('Aurel', mode), ...custom }, mode),
      radius: p.radius + 'px',
      'radius-sm': Math.round(p.radius * 0.625) + 'px',
      'radius-lg': p.radius * 1.4 + 'px',
      'control-radius': p.buttonRadius + 'px',
      'spacing-cards': p.gap + 'px',
      scale: String(p.scale / 100),
      wall: p.wallpaper ? 'url("' + pathFor(p.wallpaper) + '")' : 'none',
      'wall-opacity': String(p.opacity / 100),
      'art-opacity': String(p.backdropOpacity / 100),
      'pane-opacity': p.glassOpacity + '%',
      'pane-blur': p.glassBlur + 'px',
      columns: String(p.columns || 3),
    }
    for (const k of Object.keys(labels)) if (custom[k]) values[k] = custom[k]
    if (custom.primary && !custom.accent) values.accent = custom.primary
    const faces: FontFace[] = []
    for (const key of ['display', 'body', 'mono']) {
      const font = p.fonts[key]
      if (!font) continue
      const uploaded = /^asset:[a-f0-9]{24}$/.test(font)
      if (uploaded) {
        const face = new FontFace('Aurel' + key, 'url("' + pathFor(font.slice(6)) + '")')
        document.fonts.add(face)
        faces.push(face)
      }
      values[key] = '"' + (uploaded ? 'Aurel' + key : font.replace(/["\\]/g, '')) + '",system-ui,sans-serif'
    }
    for (const [k, v] of Object.entries(values)) root.style.setProperty('--' + k, v)
    return () => {
      delete root.dataset.motion
      delete root.dataset.smooth
      root.dataset.theme = 'dark'
      for (const k of Object.keys(values)) root.style.removeProperty('--' + k)
      for (const face of faces) document.fonts.delete(face)
    }
  }, [mode, p])
  return mode
}
export function Toggle({ label, on, change }: { label: string; on: boolean; change: () => void }) {
  return (
    <button className="toggle" type="button" role="switch" aria-checked={on} onClick={change}>
      {label}
      <span>
        <i />
      </span>
    </button>
  )
}
export function Customize() {
  const { user, save, categories, title } = useSpace(),
    assets = useAssets()
  const live = useUI((s) => s.live),
    draft = useUI((s) => s.draft),
    preview = useUI((s) => s.preview)
  const p = draft || user.preferences
  const [section, open] = useState(
      () => sections.find((s) => '#' + s.toLowerCase() === location.hash) || 'Appearance',
    ),
    [name, setName] = useState(''),
    [busy, wait] = useState(false)
  const mode = useMode(p.mode)
  const colors = resolved(p[mode], mode)
  const same = (a: unknown, b: unknown): boolean => {
    if (Object.is(a, b)) return true
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
    return (
      Object.keys(a).length === Object.keys(b).length &&
      Object.entries(a).every(([k, v]) => Object.hasOwn(b, k) && same(v, (b as Record<string, unknown>)[k]))
    )
  }
  const comparable = (prefs: Prefs) => ({
    ...prefs,
    nav: sorted(Object.keys(routes), prefs.nav),
    widgets: sorted(widgets, prefs.widgets),
    hidden: [...prefs.hidden].sort(),
    feedback: { ...prefs.feedback, soundEvents: [...prefs.feedback.soundEvents].sort() },
    icons: { ...navIcons, ...prefs.icons },
    fonts: { display: 'Manrope', body: 'DM Sans', mono: 'IBM Plex Mono', ...prefs.fonts },
  })
  const saved = comparable(user.preferences)
  const matchesSaved = (value: Prefs) => same(comparable(value), saved)
  const dirty = !!draft && !matchesSaved(p)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname,
  )
  const clear = () => {
    useUI.setState({ draft: null, live: true })
    setName('')
  }
  useEffect(
    () => () => {
      useUI.setState({ draft: null, live: true })
    },
    [],
  )
  useEffect(() => {
    if (!dirty) return
    const protect = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', protect)
    return () => window.removeEventListener('beforeunload', protect)
  }, [dirty])
  const edit = (v: Partial<Prefs>) => {
    const next = { ...p, ...v }
    preview(matchesSaved(next) ? null : next)
  }
  const commit = async (next: Prefs, notice: string) => {
    if (busy) return false
    wait(true)
    try {
      await save(next, true)
      clear()
      notify(notice)
      return true
    } catch (e) {
      notify(message(e), 'error')
      return false
    } finally {
      wait(false)
    }
  }
  const apply = async () => {
    if (!dirty || busy) return
    if (
      user.preferences.feedback.confirmDesign &&
      !(await confirmAction(
        'Apply your changes?',
        'Save these settings for your account and apply them across your workspace.',
        'Apply changes',
      ))
    )
      return
    await commit(p, 'Customization saved')
  }
  const { avatar, palettes, currency, home, timeFormat, days, reminders, statuses, priorities, linkTypes } =
    user.preferences
  const resetTarget = {
    ...emptyPrefs(),
    avatar,
    palettes,
    currency,
    home,
    timeFormat,
    days,
    reminders,
    statuses,
    priorities,
    linkTypes,
  }
  const savedIsDefault = matchesSaved(resetTarget)
  const canReset = dirty || !savedIsDefault
  const reset = async () => {
    if (busy || !canReset) return
    if (
      !(await confirmAction(
        'Reset customization?',
        savedIsDefault
          ? 'Discard your unsaved changes and return to the default design?'
          : 'Restore the default design, System mode and feedback settings. Your items, files, saved palettes and personal options will stay.' +
              (dirty ? ' Unsaved changes will be discarded.' : ''),
        'Reset customization',
        true,
      ))
    )
      return
    if (savedIsDefault) {
      clear()
      notify('Customization reset')
      return
    }
    await commit(resetTarget, 'Customization reset')
  }
  const discard = async () => {
    if (
      await confirmAction(
        'Discard changes?',
        'Restore your last saved settings. Your uploaded files will stay in the library.',
        'Discard changes',
        true,
      )
    )
      clear()
  }
  const text = (key: string, placeholder: string) => (
    <input
      aria-label={placeholder}
      placeholder={placeholder}
      value={p.labels[key] || ''}
      maxLength={80}
      onChange={(e) => {
        const labels = { ...p.labels }
        if (e.target.value) labels[key] = e.target.value
        else delete labels[key]
        edit({ labels })
      }}
    />
  )
  const visibility = (id: string) => (
    <button
      className="icon"
      aria-label={'Toggle ' + id}
      onClick={() =>
        edit({ hidden: p.hidden.includes(id) ? p.hidden.filter((v) => v !== id) : [...p.hidden, id] })
      }
    >
      {p.hidden.includes(id) ? <EyeOff /> : <Eye />}
    </button>
  )
  const fonts = [
    'Manrope',
    'DM Sans',
    'IBM Plex Mono',
    'Arial',
    'Georgia',
    'Segoe UI',
    'Verdana',
    'Trebuchet MS',
    'Times New Roman',
    'Courier New',
    'Tahoma',
    'Garamond',
    'Calibri',
    'Cambria',
    'Consolas',
  ]
  return (
    <>
      <div className="line heading">
        <h1>{title('customize')}</h1>
        <button
          className="filter"
          disabled={busy || !canReset}
          title={canReset ? 'Reset customization' : 'Already using defaults'}
          onClick={reset}
        >
          <RotateCcw />
          Reset
        </button>
      </div>
      <div className="customize-toolbar">
        <div className="tabs sub">
          {sections.map((s) => (
            <button key={s} className={s === section ? 'selected' : ''} onClick={() => open(s)}>
              {s}
            </button>
          ))}
        </div>
        <div className="section-picker">
          <Select hideLabel label="Customize section" options={sections} value={section} onChange={open} />
        </div>
        <div className="preview-toggle">
          <Toggle label="Live preview" on={live} change={() => useUI.setState({ live: !live })} />
        </div>
      </div>
      <div
        className={'settings-grid' + (section === 'Feedback' ? ' feedback-grid' : '')}
        inert={busy || undefined}
      >
        {section === 'Feedback' && <FeedbackSettings p={p} edit={edit} />}
        {section === 'Appearance' && (
          <>
            <ThemePicker p={p} edit={edit} />
            <div className="panel full">
              <h3>Custom {mode} palette</h3>
              <div className="colorgrid">
                {Object.entries(labels).map(([k, label]) => (
                  <Color
                    key={k}
                    label={label}
                    value={colors[k as keyof typeof colors]}
                    change={(v) => {
                      const palette = {
                        ...(Object.keys(p[mode]).length === Object.keys(labels).length ? colors : p[mode]),
                      }
                      const original = user.preferences[mode][k]
                      if (!original && v.toLowerCase() === colorsFor('Aurel', mode)[k]) delete palette[k]
                      else palette[k] = original?.toLowerCase() === v.toLowerCase() ? original : v
                      edit({ [mode]: palette })
                    }}
                  />
                ))}
              </div>
              <div className="tools">
                <input
                  placeholder="Save this palette as…"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <button
                  className="filter"
                  disabled={!name.trim()}
                  onClick={() => {
                    edit({ palettes: [...p.palettes, { name: name.trim(), colors }] })
                    setName('')
                  }}
                >
                  <Plus />
                  Save palette
                </button>
              </div>
            </div>
            <div className="panel">
              <h3>Brand</h3>
              <div className="brand-preview">
                <WorkspaceBrand name={p.name} logo={p.logo} />
              </div>
              <label>
                Workspace name
                <span className="tools">
                  <input
                    maxLength={40}
                    placeholder="Aurel"
                    aria-label="Workspace name"
                    value={p.name}
                    onChange={(e) => edit({ name: e.target.value })}
                  />
                  {p.name && (
                    <button
                      type="button"
                      className="icon"
                      aria-label="Reset workspace name"
                      title="Reset workspace name"
                      onClick={() => edit({ name: '' })}
                    >
                      <RotateCcw />
                    </button>
                  )}
                </span>
              </label>
              <Picture id={p.logo} set={(logo) => edit({ logo })} label="Custom logo" />
            </div>
            <div className="panel">
              <h3>Background</h3>
              <Picture id={p.wallpaper} set={(wallpaper) => edit({ wallpaper })} label="Choose wallpaper" />
              {p.wallpaper ? (
                <Range label="Image opacity" value={p.opacity} change={(opacity) => edit({ opacity })} />
              ) : (
                <Range
                  label="Background intensity"
                  value={p.backdropOpacity}
                  change={(backdropOpacity) => edit({ backdropOpacity })}
                />
              )}
            </div>
          </>
        )}
        {section === 'Typography' && (
          <>
            <div className="panel full">
              <h3>Typefaces</h3>
              <p className="desc">
                Pick a family, type the name of a font installed on this device, or upload a font file you can
                use.
              </p>
              {['display', 'body', 'mono'].map((k, i) => {
                const change = (v: string) => edit({ fonts: { ...p.fonts, [k]: v } })
                return (
                  <div className="tools wrap" key={k}>
                    <Select
                      label={['Headings', 'Body & controls', 'Captions'][i]}
                      options={[
                        ...fonts,
                        ...(assets.data || [])
                          .filter((a) => a.kind === 'font')
                          .map((a) => ({ id: 'asset:' + a.id, name: a.name })),
                      ]}
                      value={p.fonts[k] || fonts[i]}
                      onChange={change}
                      onAdd={change}
                    />
                    <Library kind="font" label="Add font" choose={(a) => change('asset:' + a[0].id)} />
                  </div>
                )
              })}
              <Range
                label="Type scale (%)"
                min={85}
                max={130}
                value={p.scale}
                change={(scale) => edit({ scale })}
              />
              <h2>The next adventure</h2>
              <p>Make each page your own.</p>
              <small>12 of 36 · In progress</small>
            </div>
            <div className="panel full">
              <h3>Text</h3>
              {Object.entries({
                greeting: 'Welcome back',
                add: 'Add item',
                search: 'Search your list…',
                progress: 'List progress',
                ...Object.fromEntries(widgets.map((w, i) => ['widget' + i, w])),
              }).map(([k, v]) => (
                <label key={k}>
                  {v}
                  {text(k, v)}
                </label>
              ))}
            </div>
          </>
        )}
        {section === 'Layout' && (
          <>
            <div className="panel">
              <h3>Cards and buttons</h3>
              <Select
                label="Default view"
                options={['Grid', 'List']}
                value={p.layout}
                onChange={(v) => edit({ layout: v as Prefs['layout'] })}
              />
              <Select
                label="Default sort"
                options={[...sorts]}
                value={p.sort}
                onChange={(sort) => edit({ sort: sort as Prefs['sort'] })}
              />
              <Select
                label="Card style"
                options={['Photo', 'Framed', 'Compact']}
                value={p.cards}
                onChange={(v) => edit({ cards: v as Prefs['cards'] })}
              />
              <Range
                label="Columns (0 = automatic)"
                value={p.columns}
                max={6}
                change={(columns) => edit({ columns })}
              />
              <Range label="Card gap" min={8} max={40} value={p.gap} change={(gap) => edit({ gap })} />
              <Range label="Corner radius" value={p.radius} max={38} change={(radius) => edit({ radius })} />
              <Range
                label="Button radius"
                value={p.buttonRadius}
                max={40}
                change={(buttonRadius) => edit({ buttonRadius })}
              />
              <Toggle
                label="Show item details"
                on={p.showMeta}
                change={() => edit({ showMeta: !p.showMeta })}
              />
              <Toggle
                label="Sidebar progress"
                on={p.showProgress}
                change={() => edit({ showProgress: !p.showProgress })}
              />
            </div>
            <div className="panel">
              <h3>Dashboard order</h3>
              <Sortable ids={sorted(widgets, p.widgets)} change={(widgets) => edit({ widgets })}>
                {(id) => (
                  <div className="line grow">
                    {id}
                    {visibility(id)}
                  </div>
                )}
              </Sortable>
              <Select
                label="Motion"
                options={['System', 'Reduced', 'Full']}
                value={p.motion}
                onChange={(m) => edit({ motion: m as Prefs['motion'] })}
              />
              <Toggle label="Smooth scrolling" on={p.smooth} change={() => edit({ smooth: !p.smooth })} />
            </div>
          </>
        )}
        {section === 'Navigation' && (
          <>
            <div className="panel">
              <h3>Pages</h3>
              <p className="desc">Drag to arrange. Click an icon to use a symbol, emoji or your own image.</p>
              <Sortable ids={sorted(Object.keys(routes), p.nav)} change={(nav) => edit({ nav })}>
                {(id) => (
                  <>
                    <Icons
                      value={p.icons[id] || navIcons[id]}
                      set={(v) => edit({ icons: { ...p.icons, [id]: v } })}
                    />
                    {text(id, routes[id as keyof typeof routes])}
                    {!['settings', 'customize', 'items'].includes(id) && visibility(id)}
                  </>
                )}
              </Sortable>
            </div>
            <div className="panel">
              <h3>Categories</h3>
              <Sortable
                ids={sorted(
                  categories.map((c) => c.id),
                  p.categories,
                )}
                categoryName={(id) => categories.find((c) => c.id === id)!.name}
                change={(categories) => edit({ categories })}
              >
                {(id) => {
                  const c = categories.find((c) => c.id === id)!
                  return <span>{c.name}</span>
                }}
              </Sortable>
            </div>
          </>
        )}
        {section === 'Options' && (
          <>
            <div className="panel">
              <h3>Personal options</h3>
              {(['statuses', 'priorities', 'linkTypes'] as const).map((k, i) => (
                <div key={k} className="field">
                  {['Additional statuses', 'Additional priorities', 'Reference link types'][i]}
                  <Tags values={p[k]} change={(v) => edit({ [k]: v })} />
                </div>
              ))}
              <p className="desc">Removing an option here preserves entries that already use it.</p>
            </div>
            <div className="panel">
              <h3>Defaults</h3>
              <Select
                label="Start page"
                options={Object.entries(routes)
                  .slice(0, 6)
                  .map(([id, name]) => ({ id, name }))}
                value={p.home}
                onChange={(v) => edit({ home: v as Prefs['home'] })}
              />
              <Select
                label="Dates"
                value={p.timeFormat}
                options={['Short', 'Medium', 'Long']}
                onChange={(v) => edit({ timeFormat: v as Prefs['timeFormat'] })}
              />
              <Select
                label="Currency"
                value={p.currency}
                options={Intl.supportedValuesOf('currency')}
                onChange={(currency) => edit({ currency })}
                onAdd={(currency) => edit({ currency })}
              />
            </div>
          </>
        )}
      </div>
      {dirty && (
        <div className="savebar">
          <button className="filter" disabled={!dirty || busy} onClick={discard}>
            Discard
          </button>
          <button className="primary" disabled={!dirty || busy} onClick={apply}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      )}
      {blocker.state === 'blocked' && (
        <Modal
          title="Save before leaving?"
          close={() => {
            if (!busy) blocker.reset()
          }}
        >
          <p>Your changes are still in Customize. Choose what to do before you leave.</p>
          <div className="decision">
            <button data-focus className="filter" disabled={busy} onClick={() => blocker.reset()}>
              Keep editing
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={() => {
                clear()
                blocker.proceed()
              }}
            >
              Discard
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={async () => {
                if (await commit(p, 'Customization saved')) blocker.proceed()
              }}
            >
              Save and leave
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
