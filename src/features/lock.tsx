import { visibilityNotice } from './privacy-panel'
import { useRef, useState, type PointerEvent } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Grip,
  KeyRound,
  LockKeyhole,
  RotateCcw,
  ScanLine,
} from 'lucide-react'
import { InlineAlert } from '../components/feedback'
import { Modal } from '../components/ui'
import {
  clearVisit,
  lockSetup,
  message,
  notify,
  send,
  updateUser,
  type LockMethod,
  type User,
} from '../core'
import '../styles/lock.css'

const methods = {
  pin: { label: 'PIN', icon: Grip, hint: 'Choose 6 to 12 digits.' },
  phrase: { label: 'Passphrase', icon: KeyRound, hint: 'Use a word or phrase with at least 6 characters.' },
  pattern: { label: 'Pattern', icon: ScanLine, hint: 'Drag or tap at least 5 different dots in order.' },
}
type FieldProps = { value: string; change: (next: string) => void; label: string }

function Pattern({ value, change, label }: FieldProps) {
  const path = useRef(value)
  const draw = (id: string) => {
    if (id && !path.current.includes(id)) {
      path.current += id
      change(path.current)
    }
  }
  const hit = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) * 3) / rect.width
    const y = ((e.clientY - rect.top) * 3) / rect.height
    if (x < 0 || x >= 3 || y < 0 || y >= 3 || Math.hypot((x % 1) - 0.5, (y % 1) - 0.5) > 0.38) return
    draw(String(1 + Math.floor(x) + 3 * Math.floor(y)))
  }
  return (
    <div className="pattern-field">
      <span>{label}</span>
      <div
        role="group"
        aria-label={label}
        className="pattern"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          path.current = value
          e.currentTarget.setPointerCapture(e.pointerId)
          hit(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) hit(e)
        }}
      >
        <svg viewBox="0 0 300 300" aria-hidden="true">
          <polyline
            points={[...value]
              .map((id) => {
                const i = Number(id) - 1
                return 50 + (i % 3) * 100 + ',' + (50 + Math.floor(i / 3) * 100)
              })
              .join(' ')}
          />
        </svg>
        {Array.from({ length: 9 }, (_, i) => {
          const id = String(i + 1)
          return (
            <button
              type="button"
              key={id}
              aria-label={'Dot ' + id}
              aria-pressed={value.includes(id)}
              onClick={() => {
                path.current = value
                draw(id)
              }}
            >
              <i />
            </button>
          )
        })}
      </div>
      <button type="button" className="textlink" disabled={!value} onClick={() => change('')}>
        <RotateCcw /> Clear pattern
      </button>
    </div>
  )
}

function LockField({ method, ...props }: FieldProps & { method: LockMethod }) {
  const [visible, setVisible] = useState(false)
  if (method === 'pattern') return <Pattern {...props} />
  const pin = method === 'pin'
  return (
    <label>
      {props.label}
      <div className="password">
        <input
          autoFocus
          data-focus
          required
          aria-label={props.label}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          type={visible ? 'text' : 'password'}
          inputMode={pin ? 'numeric' : 'text'}
          maxLength={pin ? 12 : 72}
          value={props.value}
          className={pin ? 'lock-pin' : ''}
          onChange={(e) => props.change(pin ? e.target.value.replace(/\D/g, '') : e.target.value)}
        />
        <button
          type="button"
          aria-label={visible ? 'Hide entry' : 'Show entry'}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </label>
  )
}

function LockForm({ existing, done }: { existing?: LockMethod; done?: () => void }) {
  const changing = Boolean(done)
  const setup = !existing || changing
  const [method, choose] = useState<LockMethod>(setup ? 'pin' : existing)
  const [current, saveCurrent] = useState('')
  const [first, remember] = useState('')
  const [value, enter] = useState('')
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const verifying = changing && !current
  const active = verifying ? existing! : method
  const input = methods[active]
  const change = (next: string) => {
    fail('')
    enter(next)
  }
  const submit = async () => {
    if (!value || busy) return
    if (verifying) {
      saveCurrent(value)
      change('')
      return
    }
    const data = { method, secret: first || value, confirm: value, current }
    if (setup) {
      const result = lockSetup.safeParse(data)
      if (!result.success) {
        fail(result.error.issues[0].message)
        return
      }
      if (!first) {
        remember(value)
        change('')
        return
      }
    }
    wait(true)
    try {
      const response = await (setup
        ? send<{ user: User }>('auth/lock', data, 'PUT')
        : send<{ user: User }>('auth/unlock', { secret: value }))
      updateUser(response.user)
      done?.()
    } catch (e) {
      fail(message(e))
      enter('')
      remember('')
      saveCurrent('')
    } finally {
      wait(false)
    }
  }
  const label = (verifying ? 'Current ' : first ? 'Confirm ' : setup ? 'New ' : '') + input.label
  return (
    <form
      className="lock-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      {setup && !verifying && !first && (
        <div className="lock-options" role="group" aria-label="Lock type">
          {(Object.keys(methods) as LockMethod[]).map((id) => {
            const option = methods[id]
            return (
              <button
                type="button"
                key={id}
                aria-pressed={id === method}
                onClick={() => {
                  if (id !== method) {
                    choose(id)
                    change('')
                  }
                }}
              >
                <option.icon /> {option.label}
              </button>
            )
          })}
        </div>
      )}
      {setup && !verifying && (
        <p className="desc">{first ? 'Repeat your entry to confirm it.' : input.hint}</p>
      )}
      <LockField key={label} method={active} label={label} value={value} change={change} />
      {error && <InlineAlert>{error}</InlineAlert>}
      <button type="submit" className="primary" disabled={busy || !value}>
        {busy
          ? 'Checking…'
          : !setup
            ? 'Unlock'
            : !first
              ? 'Continue'
              : changing
                ? 'Change app lock'
                : 'Set app lock'}
        <ArrowRight />
      </button>
      {(first || current) && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (first) remember('')
            else saveCurrent('')
            change('')
          }}
        >
          <ArrowLeft /> Back
        </button>
      )}
    </form>
  )
}

export function ChangeLock({ method }: { method: LockMethod }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="filter" onClick={() => setOpen(true)}>
        <LockKeyhole /> Change app lock
      </button>
      {open && (
        <Modal title="Change app lock" close={() => setOpen(false)}>
          <p className="desc">
            Verify your existing lock, then choose a new one. Other devices will be signed out.
          </p>
          <LockForm
            existing={method}
            done={() => {
              setOpen(false)
              notify('App lock changed')
            }}
          />
        </Modal>
      )}
    </>
  )
}

export function LockScreen({ method, mode }: { method: LockMethod | null; mode: 'dark' | 'light' }) {
  const [recover, setRecover] = useState(false)
  const [error, fail] = useState('')
  const leave = async (reset: boolean) => {
    try {
      await send('auth/logout', {})
      clearVisit(null)
      window.location.replace(reset ? '/?recover=1' : '/')
    } catch (e) {
      fail(message(e))
    }
  }
  return (
    <main className="lock-screen">
      <motion.section className="lock-card" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <img className="logo" src={'/branding/logo-on-' + mode + '.svg'} alt="Aurel" />
        <div className="lock-seal">
          <LockKeyhole />
        </div>
        <h1>{recover ? 'Recover access' : method ? 'Unlock Aurel' : 'Set up your app lock'}</h1>
        {!recover && <small className="desc">{visibilityNotice}</small>}
        {recover ? (
          <>
            <p className="desc">
              Sign out and use your email and saved recovery code to reset both your password and app lock.
            </p>
            <button className="primary" onClick={() => leave(true)}>
              Start recovery
            </button>
            <button onClick={() => setRecover(false)}>Cancel</button>
          </>
        ) : (
          <>
            <p className="desc">
              {method
                ? method === 'pattern'
                  ? 'Draw your pattern to open your space.'
                  : method === 'pin'
                    ? 'Enter your PIN to open your space.'
                    : 'Enter your passphrase to open your space.'
                : 'Choose a separate lock for every visit. Keep it different from your sign-in password.'}
            </p>
            <LockForm existing={method ?? undefined} />
            <div className="lock-links">
              {method && <button onClick={() => setRecover(true)}>Forgot app lock?</button>}
              <button onClick={() => leave(false)}>Sign out</button>
            </div>
          </>
        )}
        {error && <InlineAlert>{error}</InlineAlert>}
      </motion.section>
    </main>
  )
}
