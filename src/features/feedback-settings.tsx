import { useState } from 'react'
import { Volume2, BellRing, SlidersHorizontal } from 'lucide-react'
import { notify, useAssets, type Feedback, type Prefs } from '../core'
import { confirmAction, playCue, unlock, type Severity } from '../signals'
import { Toggle } from './customize'
import { screens, StatusScreen, type Screen } from '../components/feedback'
import { Icons, Library } from '../components/library'
import { Select } from '../components/ui'
export function FeedbackSettings({ p, edit }: { p: Prefs; edit: (patch: Partial<Prefs>) => void }) {
  const f = p.feedback
  const assets = useAssets()
  const [kind, choose] = useState<Severity>('success')
  const [screen, setScreen] = useState<Screen>('loading')
  const update = (v: Partial<Feedback>) => edit({ feedback: { ...f, ...v } })
  const changeIcon = (key: string, value: string) => {
    const icons = { ...p.icons }
    if (value) icons[key] = value
    else delete icons[key]
    edit({ icons })
  }
  const icon = (key: string, defaultIcon: string, label: string) => (
    <div className="tools wrap">
      <Icons label={label} value={p.icons[key] || defaultIcon} set={(v) => changeIcon(key, v)} />
      {p.icons[key] ? (
        <button className="textlink" onClick={() => changeIcon(key, '')}>
          Use default
        </button>
      ) : (
        <span className="desc">{label}</span>
      )}
    </div>
  )
  const text = (key: string, label: string, placeholder: string) => (
    <label>
      {label}
      <input
        maxLength={80}
        value={p.labels[key] || ''}
        placeholder={placeholder}
        onChange={(e) => {
          const labels = { ...p.labels }
          if (e.target.value) labels[key] = e.target.value
          else delete labels[key]
          edit({ labels })
        }}
      />
    </label>
  )
  const select = <K extends keyof Feedback>(label: string, key: K, options: string[]) => (
    <Select label={label} options={options} value={String(f[key])} onChange={(v) => update({ [key]: v })} />
  )
  const range = (label: string, key: 'volume' | 'speed' | 'duration', min: number, max: number) => (
    <label>
      <span className="line">
        {label}
        <small>
          {f[key]}
          {key === 'duration' ? 's' : '%'}
        </small>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={f[key]}
        onChange={(e) => update({ [key]: +e.target.value })}
      />
    </label>
  )
  const toggle = (label: string, key: keyof Feedback) => (
    <Toggle label={label} on={!!f[key]} change={() => update({ [key]: !f[key] })} />
  )
  const clip = assets.data?.find((a) => a.id === f.clip)
  const messages = {
    success: 'Changes saved',
    info: 'You’re back online',
    warning: 'Review your changes',
    error: 'Couldn’t save changes',
  }
  const pickEvent = (
    <Select
      label="Alert type"
      value={kind}
      options={Object.keys(messages).map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1) }))}
      onChange={(v) => choose(v as Severity)}
    />
  )
  const artKey = screen === 'server' ? 'offline' : screen
  return (
    <>
      <div className="feedback-stack">
        <div className="panel">
          <h3>Alerts</h3>
          {toggle('Show success and info alerts', 'alerts')}
          <p className="desc">Warnings and errors always appear.</p>
          <div className="pair">
            {select('Style', 'style', ['Glass', 'Solid', 'Outline'])}
            {select('Position', 'position', [
              'Top left',
              'Top center',
              'Top right',
              'Bottom left',
              'Bottom center',
              'Bottom right',
            ])}
          </div>
          {range('Time on screen', 'duration', 2, 12)}
          {pickEvent}
          {icon(
            'notice' + kind,
            { success: 'CircleCheck', info: 'Bell', warning: 'AlarmClock', error: 'Activity' }[kind],
            'Change alert icon',
          )}
          {text('sample' + kind, 'Alert heading', 'Optional heading')}
          <button className="filter" onClick={() => notify(messages[kind], kind, p)}>
            <BellRing />
            Preview alert
          </button>
        </div>
        <div className="panel">
          <h3>Confirmations</h3>
          {select('Dialog style', 'confirmStyle', ['Standard', 'Compact'])}
          {toggle('Confirm design changes', 'confirmDesign')}
          {toggle('Confirm list and category reordering', 'confirmOrder')}
          {toggle('Confirm quick status changes', 'confirmStatus')}
          {toggle('Confirm starring an item', 'confirmStar')}
          <p className="desc">Reset, delete, and account security actions always ask first.</p>
          {icon('confirmation', 'Check', 'Change confirmation icon')}
          {text('cancelAction', 'Cancel label', 'Cancel')}
          <button
            className="filter"
            onClick={() =>
              void confirmAction(
                'Preview confirmation',
                'This is a sample. It won’t change your settings.',
                'Got it',
                false,
                p,
              )
            }
          >
            <SlidersHorizontal />
            Preview dialog
          </button>
        </div>
      </div>
      <div className="feedback-stack">
        <div className="panel">
          <h3>Notification sounds</h3>
          {toggle('Play sounds', 'sound')}
          {select('Sound', 'tone', ['Glass', 'Drop', 'Click', 'Chime', ...(f.clip ? ['Custom'] : [])])}
          <div className="tools wrap">
            <Library
              kind="audio"
              label="Choose sound"
              choose={(a) => update({ clip: a[0].id, tone: 'Custom' })}
            />
            {f.clip && (
              <button
                className="textlink"
                onClick={() => update({ clip: '', tone: f.tone === 'Custom' ? 'Glass' : f.tone })}
              >
                Remove sound
              </button>
            )}
          </div>
          {clip && <div className="desc">{clip.name} · up to 1.8 seconds</div>}
          {range('Volume', 'volume', 0, 100)}
          <span className="desc">Play sounds for</span>
          <div className="tools wrap sound-events">
            {(Object.keys(messages) as Severity[]).map((k) => (
              <button
                type="button"
                key={k}
                aria-pressed={f.soundEvents.includes(k)}
                className="chip"
                onClick={() =>
                  update({
                    soundEvents: f.soundEvents.includes(k)
                      ? f.soundEvents.filter((t) => t !== k)
                      : [...f.soundEvents, k],
                  })
                }
              >
                {k}
              </button>
            ))}
          </div>
          <button
            className="filter"
            disabled={!f.volume}
            onClick={() => {
              unlock()
              playCue(f, kind, true)
            }}
          >
            <Volume2 />
            Preview sound
          </button>
        </div>
        <div className="panel">
          <h3>Loading and error screens</h3>
          <Select
            label="Screen"
            value={screen}
            options={[
              { id: 'loading', name: 'Loading' },
              { id: 'missing', name: '404 · Page not found' },
              { id: 'offline', name: 'No internet' },
              { id: 'server', name: 'Service unavailable' },
            ]}
            onChange={(v) => setScreen(v as Screen)}
          />
          <StatusScreen preview screen={screen} p={p} action={() => notify('Preview only', 'info', p)} />
          {select(screen === 'server' ? 'Animation (shared with offline)' : 'Animation', artKey, [
            'Orbit',
            'Ripple',
            'Float',
            'Still',
          ])}
          {range('Animation speed', 'speed', 50, 180)}
          {icon(
            screen + 'Art',
            { missing: 'Compass', loading: 'Activity', offline: 'Cloud', server: 'Bot' }[screen],
            'Choose icon or image',
          )}
          {text(screen + 'Title', 'Title', screens[screen][0])}
          {text(screen + 'Text', 'Description', screens[screen][1])}
          {screen !== 'loading' &&
            text(screen + 'Action', 'Button label', screen === 'missing' ? 'Go home' : 'Try again')}
        </div>
      </div>
    </>
  )
}
