import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  CheckCircle2,
  Info,
  TriangleAlert,
  CircleAlert,
  X,
  ShieldCheck,
  RotateCw,
  ArrowLeft,
  WifiOff,
  Compass,
  LoaderCircle,
  Unplug,
} from 'lucide-react'
import { Modal } from './ui'
import { SymbolIcon } from './library'
import { cache, emptyPrefs, notify, useSpace, type Prefs } from '../core'
import { dismiss, playCue, unlock, useSignals, type Notice } from '../signals'

const base = emptyPrefs()
export function InlineAlert({ children }: { children?: string }) {
  const p = useSpace()?.p || base
  useEffect(() => {
    if (children) playCue(p.feedback, 'error')
  }, [children])
  if (!children) return null
  return (
    <p className="inline-error" role="alert">
      <CircleAlert />
      {children}
    </p>
  )
}
const icons = { success: CheckCircle2, info: Info, warning: TriangleAlert, error: CircleAlert }
function Alert({ notice, p }: { notice: Notice; p: Prefs }) {
  const el = useRef<HTMLDivElement>(null)
  const { message, kind, id, preview } = notice
  const [paused, pause] = useState(false)
  const settings = preview || p,
    f = settings.feedback
  const visible = f.alerts || preview || kind === 'error' || kind === 'warning'
  const Icon = icons[kind]
  useLayoutEffect(() => {
    const node = el.current
    if (node?.showPopover && !node.matches(':popover-open')) node.showPopover()
  }, [visible])
  useEffect(() => {
    playCue(f, kind)
  }, [id])
  useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(() => dismiss(id), visible ? f.duration * 1000 : 50)
    return () => clearTimeout(timer)
  }, [id, paused, visible, f.duration])
  if (!visible) return null
  return (
    <div
      ref={el}
      popover="manual"
      className="toast"
      data-position={f.position}
      data-style={f.style}
      data-kind={kind}
      onMouseEnter={() => pause(true)}
      onMouseLeave={() => pause(false)}
      onFocus={() => pause(true)}
      onBlur={() => pause(false)}
    >
      <span className="cue-icon">
        {settings.icons['notice' + kind] ? <SymbolIcon name={settings.icons['notice' + kind]} /> : <Icon />}
      </span>
      <span role={kind === 'error' ? 'alert' : 'status'}>
        {settings.labels['sample' + kind] && <strong>{settings.labels['sample' + kind]}</strong>}
        {message}
      </span>
      <button type="button" className="icon" aria-label="Dismiss alert" onClick={() => dismiss(id)}>
        <X />
      </button>
    </div>
  )
}
export function FeedbackHost({ p = base }: { p?: Prefs }) {
  const { notice, question } = useSignals()
  const settings = question?.preview || p
  useEffect(() => {
    function prime() {
      if (p.feedback.sound) unlock()
    }
    window.addEventListener('pointerdown', prime, true)
    window.addEventListener('keydown', prime, true)
    return () => {
      window.removeEventListener('pointerdown', prime, true)
      window.removeEventListener('keydown', prime, true)
    }
  }, [p.feedback.sound])
  useEffect(() => {
    if (question) playCue(settings.feedback, 'warning')
  }, [question])
  return (
    <>
      {notice && <Alert key={notice.id} notice={notice} p={p} />}
      {question && (
        <Modal title={question.title} close={() => question.answer(false)}>
          <div className={'confirmation ' + settings.feedback.confirmStyle}>
            {settings.feedback.confirmStyle === 'Standard' && (
              <div className={'cue-icon ' + (question.danger ? 'danger' : '')}>
                {settings.icons.confirmation ? (
                  <SymbolIcon name={settings.icons.confirmation} />
                ) : question.danger ? (
                  <TriangleAlert />
                ) : (
                  <ShieldCheck />
                )}
              </div>
            )}
            <p>{question.description}</p>
          </div>
          <div className="decision">
            <button data-focus type="button" className="filter" onClick={() => question.answer(false)}>
              {settings.labels.cancelAction || 'Cancel'}
            </button>
            <button
              type="button"
              className={'primary' + (question.danger ? ' destructive' : '')}
              onClick={() => question.answer(true)}
            >
              {question.action}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export type Screen = 'loading' | 'offline' | 'missing' | 'server'
export const screens = {
  loading: ['Loading your space', 'Getting your list ready…'],
  missing: ['Page not found', 'This page may have moved, or the link may be incomplete.'],
  offline: ['You’re offline', 'Check your connection and try again.'],
  server: ['Service unavailable', 'Check that the backend is running, then try again.'],
}
export function StatusArt({ p = base, screen }: { p?: Prefs; screen: Screen }) {
  const name = p.icons[screen + 'Art'] || (screen === 'loading' && p.logo ? 'asset:' + p.logo : '')
  const Icon = { offline: WifiOff, missing: Compass, loading: LoaderCircle, server: Unplug }[screen]
  const animation = p.feedback[screen === 'server' ? 'offline' : screen]
  return (
    <div
      className="status-art"
      aria-hidden="true"
      data-animation={p.motion === 'Reduced' ? 'Still' : animation}
      style={{ '--period': 240 / p.feedback.speed + 's' } as CSSProperties}
    >
      <i />
      <i />
      <i />
      <span>
        {name ? (
          <SymbolIcon name={name} />
        ) : screen === 'loading' ? (
          <span className="loader-mark" />
        ) : (
          <Icon />
        )}
      </span>
    </div>
  )
}
export function StatusScreen({
  screen,
  p = base,
  action,
  preview = false,
  small = false,
}: {
  screen: Screen
  p?: Prefs
  action?: () => void
  preview?: boolean
  small?: boolean
}) {
  const busy = screen === 'loading',
    missing = screen === 'missing'
  return (
    <section
      className={'system-screen' + (preview ? ' sample' : '') + (small ? ' inline-status' : '')}
      role={busy ? 'status' : undefined}
      aria-live="polite"
    >
      <div className="art-row">
        {missing && <b>4</b>}
        <StatusArt screen={screen} p={p} />
        {missing && <b>4</b>}
      </div>
      <h2>{p.labels[screen + 'Title'] || screens[screen][0]}</h2>
      {!small && <p>{p.labels[screen + 'Text'] || screens[screen][1]}</p>}
      {!busy && action && (
        <button className="primary" onClick={action}>
          {missing ? <ArrowLeft /> : <RotateCw />}
          {p.labels[screen + 'Action'] || (missing ? 'Go home' : 'Try again')}
        </button>
      )}
    </section>
  )
}

export function useNetwork() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}
export function Connection({ p = base, online }: { p?: Prefs; online: boolean }) {
  const [open, show] = useState(false)
  const last = useRef(online)
  useEffect(() => {
    if (online && !last.current) {
      show(false)
      notify('Back online', 'info')
      void cache.refetchQueries({ predicate: (q) => q.state.status === 'error', type: 'active' })
    }
    if (!online && last.current) playCue(p.feedback, 'warning')
    last.current = online
  }, [online])
  if (online) return null
  return (
    <>
      <button className="connection-badge" onClick={() => show(true)}>
        <StatusArt screen="offline" p={p} />
        {p.labels.offlineTitle || screens.offline[0]}
      </button>
      {open && (
        <Modal title="Connection" close={() => show(false)}>
          <StatusScreen
            preview
            screen="offline"
            p={p}
            action={() => {
              if (!navigator.onLine) {
                notify('Still offline. Your current view will stay open.', 'warning')
                return
              }
              window.dispatchEvent(new Event('online'))
            }}
          />
          <button className="filter" onClick={() => show(false)}>
            Keep working
          </button>
        </Modal>
      )}
    </>
  )
}
