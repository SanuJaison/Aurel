import { ContactButtons } from './inbox'
import { PrivacyNotice } from './privacy-panel'
import { InstallApp } from './install'
import { InlineAlert } from '../components/feedback'
import { ChangeLock } from './lock'
import { useState } from 'react'
import { confirmAction } from '../signals'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { ArrowRight, Download, KeyRound, LogOut, Eye, EyeOff, Check, Shield, Copy } from 'lucide-react'
import {
  useSpace,
  updateUser,
  show,
  signedOut,
  api,
  send,
  notify,
  message,
  registration,
  email,
  password,
  today,
  type User,
  type Locked,
  type Asset,
  privateFile,
} from '../core'
import { Modal } from '../components/ui'
import { Picture } from '../components/library'
import { Toggle } from './customize'
function download(name: string, blob: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
function Code({ code, finish }: { code: string; finish: () => void }) {
  return (
    <div className="stack">
      <Shield />
      <h2>Save your recovery code</h2>
      <p className="desc">
        Use this code with your email if you forget your password or app lock. Keep it private. A new
        code replaces the previous one.
      </p>
      <code className="secret">{code}</code>
      <div className="tools wrap">
        <button className="filter" onClick={() => download('aurel-recovery.txt', new Blob([code]))}>
          <Download />
          Download
        </button>
        <button
          className="filter"
          onClick={() =>
            navigator.clipboard
              .writeText(code)
              .then(() => notify('Copied'))
              .catch(() => notify('Select the code to copy it manually.', 'info'))
          }
        >
          <Copy />
          Copy
        </button>
      </div>
      <button className="primary" onClick={finish}>
        <Check />I saved my code
      </button>
    </div>
  )
}
function Password({
  name = 'Password',
  value,
  onChange,
}: {
  name?: string
  value: string
  onChange: (s: string) => void
}) {
  const [visible, show] = useState(false)
  return (
    <label>
      {name}
      <div className="password">
        <input
          required
          type={visible ? 'text' : 'password'}
          aria-label={name}
          autoComplete={name === 'Current password' ? 'current-password' : 'new-password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => show(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </label>
  )
}
export function Auth() {
  const [mode, set] = useState<'login' | 'register' | 'reset'>(
      new URLSearchParams(location.search).has('recover') ? 'reset' : 'login',
    ),
    [result, ready] = useState<{ user: Locked; recoveryCode: string } | null>(null),
    [visible, toggle] = useState(false),
    [error, fail] = useState('')
  const registerMode = mode === 'register',
    resetMode = mode === 'reset'
  const schema = z.object({
    name: registerMode ? registration.shape.name : z.string().optional(),
    email,
    password: mode === 'login' ? z.string().min(1) : password,
    confirmPassword: resetMode ? z.string().min(1, 'Confirm your new password.') : z.string().optional(),
    code: resetMode ? z.string().trim().min(1) : z.string().optional(),
  })
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm({ resolver: zodResolver(schema) })
  const entry = useWatch({ control, name: 'password', defaultValue: '' })
  const passwordCheck = mode !== 'login' && entry ? password.safeParse(entry) : null
  const switchTo = (m: typeof mode) => {
    reset()
    toggle(false)
    fail('')
    set(m)
  }
  const submit = handleSubmit(async (data) => {
    if (resetMode && data.confirmPassword !== data.password) {
      fail('Passwords do not match.')
      return
    }
    try {
      const response = await send<{ user: Locked; recoveryCode?: string }>('auth/' + mode, data)
      if (response.recoveryCode) ready({ user: response.user, recoveryCode: response.recoveryCode })
      else updateUser(response.user)
    } catch (e) {
      fail(message(e))
    }
  })
  return (
    <motion.div
      className="account"
      key={result ? 'code' : mode}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.23 }}
    >
      {result ? (
        <Code code={result.recoveryCode} finish={() => updateUser(result.user)} />
      ) : (
        <>
          <h1>{registerMode ? 'Create your account' : resetMode ? 'Reset password' : 'Welcome back'}</h1>
          <p className="desc">
            {registerMode
              ? 'Build your personal bucket list.'
              : resetMode
                ? 'Use your saved code to reset your password and set a new app lock.'
                : 'Sign in to your bucket list.'}
          </p>
          <form
            onSubmit={submit}
            noValidate
            onKeyDown={(event) => {
              const input = event.target
              if (
                event.key !== 'Enter' ||
                event.nativeEvent.isComposing ||
                !(input instanceof HTMLInputElement)
              )
                return
              const fields = Array.from(
                event.currentTarget.querySelectorAll<HTMLInputElement>('input[name]'),
              )
              const next = fields[fields.indexOf(input) + 1]
              if (next && !next.value) {
                event.preventDefault()
                next.focus()
              }
            }}
          >
            {registerMode && (
              <label>
                Name
                <input
                  enterKeyHint="next"
                  {...register('name')}
                  placeholder="Your name"
                  autoComplete="name"
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                enterKeyHint="next"
                autoCapitalize="none"
                spellCheck={false}
                {...register('email')}
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            {resetMode && (
              <label>
                Recovery code
                <input
                  enterKeyHint="next"
                  autoCapitalize="none"
                  autoComplete="off"
                  {...register('code')}
                />
              </label>
            )}
            <label>
              <span className="line">
                {resetMode ? 'New password' : 'Password'}
                {passwordCheck && (
                  <span className="password-hint" role="status">
                    {passwordCheck.success ? (
                      <>
                        <Check /> Length OK
                      </>
                    ) : (
                      passwordCheck.error.issues[0].message
                    )}
                  </span>
                )}
              </span>
              <div className="password">
                <input
                  type={visible ? 'text' : 'password'}
                  enterKeyHint={resetMode ? 'next' : 'done'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={mode === 'login' ? 'Enter your password' : 'At least 10 characters'}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => toggle(!visible)}
                  aria-label={visible ? 'Hide password' : 'Show password'}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {resetMode && (
              <label>
                Confirm new password
                <input
                  type={visible ? 'text' : 'password'}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  {...register('confirmPassword')}
                />
              </label>
            )}
            {mode === 'login' && (
              <button type="button" className="textlink" onClick={() => switchTo('reset')}>
                Forgot password?
              </button>
            )}
            {(error || Object.keys(errors).length > 0) && (
              <InlineAlert>{error || Object.values(errors)[0]?.message}</InlineAlert>
            )}
            {!resetMode && <PrivacyNotice />}
            <button className="primary" disabled={isSubmitting}>
              {isSubmitting
                ? 'Please wait…'
                : registerMode
                  ? 'Create account'
                  : resetMode
                    ? 'Reset password'
                    : 'Sign in'}{' '}
              <ArrowRight />
            </button>
          </form>
          <p className="desc">
            {mode === 'login' ? 'New to Aurel? ' : 'Already have an account? '}
            <button onClick={() => switchTo(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </p>
        </>
      )}
    </motion.div>
  )
}
export function Logout() {
  const [error, fail] = useState('')
  async function finish() {
    try {
      await send('auth/logout', {})
      signedOut()
      window.location.replace('/')
    } catch (e) {
      fail(message(e))
    }
  }
  return (
    <Modal title="Sign out?" close={() => show(null)}>
      <p>You’ll need your password to open this space again.</p>
      {error && <InlineAlert>{error}</InlineAlert>}
      <div className="decision">
        <button data-focus className="filter" onClick={() => show(null)}>
          Cancel
        </button>
        <button className="primary" onClick={finish}>
          Sign out
        </button>
      </div>
    </Modal>
  )
}
export function Settings() {
  const { user, p, save, title, go } = useSpace()
  const [reminders, setReminders] = useState(p.reminders)
  const [name, setName] = useState(user.name),
    [repeat, setRepeat] = useState(''),
    [passwordError, showError] = useState(''),
    [replacing, setReplacing] = useState(false),
    [pass, current] = useState(''),
    [next, change] = useState(''),
    [code, setCode] = useState(''),
    [busy, wait] = useState(''),
    [days, setDays] = useState(p.days)
  const run = async (key: string, action: () => Promise<void>) => {
    if (busy) return
    wait(key)
    try {
      await action()
    } catch (e) {
      notify(message(e), 'error')
    } finally {
      wait('')
    }
  }
  const profile = () =>
    run('profile', async () => {
      updateUser(await send<User>('auth/profile', { name }, 'PUT'))
      notify('Account updated')
    })
  const security = (reset: boolean) =>
    run('security', async () => {
      showError('')
      if (!reset) {
        const valid = password.safeParse(next)
        if (!valid.success) {
          showError(valid.error.issues[0].message)
          return
        }
        if (next !== repeat) {
          showError('Passwords do not match.')
          return
        }
        if (
          !(await confirmAction(
            'Change password?',
            'Other sessions will be signed out and your recovery code will be replaced. Save the new code when it appears.',
            'Update password',
            true,
          ))
        )
          return
      }
      try {
        const data = await send<{ recoveryCode: string }>(
          'auth/' + (reset ? 'code' : 'password'),
          reset ? { currentPassword: pass } : { password: next, confirmPassword: repeat },
          'PUT',
        )
        current('')
        change('')
        setRepeat('')
        setReplacing(false)
        setCode(data.recoveryCode)
      } catch (e) {
        showError(message(e))
      }
    })
  const backup = (full: boolean) =>
    run('backup', async () => {
      const result = await api<{ media: Asset[] }>('account/export')
      const json = JSON.stringify(result, null, 2),
        file = 'aurel-' + today()
      if (!full) return download(file + '.json', new Blob([json], { type: 'application/json' }))
      const { zipSync, strToU8 } = await import('fflate')
      const files: Record<string, Uint8Array> = { 'journal.json': strToU8(json) }
      for (const asset of result.media) {
        const r = await privateFile(asset.id)
        files['files/' + asset.id + '-' + asset.name.replace(/[^a-z0-9. _-]/gi, '_')] = new Uint8Array(
          await r.arrayBuffer(),
        )
      }
      download(
        file + '.zip',
        new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: 'application/zip' }),
      )
    })
  return (
    <>
      <div className="line heading">
        <h1>{title('settings')}</h1>
        <button className="filter" onClick={() => show({ type: 'logout' })}>
          <LogOut />
          Sign out
        </button>
      </div>
      <div className="settings-grid account-grid mt-7">
        <div className="panel">
          <h3>Account</h3>
          <Picture
            id={p.avatar}
            label="Profile photo"
            set={(avatar) =>
              run('photo', async () => {
                if (
                  await confirmAction(
                    'Update profile photo?',
                    avatar
                      ? 'Use this image for your account?'
                      : 'Remove the current photo from your account?',
                    'Update photo',
                  )
                ) {
                  await save({ avatar })
                  notify('Profile photo updated')
                }
              })
            }
          />
          <label>
            Name
            <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Email
            <input type="email" readOnly value={user.email} aria-readonly="true" />
          </label>
          <label>
            Account ID
            <input readOnly value={user.id} onClick={(e) => e.currentTarget.select()} />
          </label>
          <button className="primary" disabled={!!busy} onClick={profile}>
            Save profile
          </button>
        </div>
        <div className="panel">
          <h3>Security</h3>
          <ChangeLock method={user.lockMethod} />
          <form
            onSubmit={(e) => {
              e.preventDefault()
              security(false)
            }}
          >
            <Password
              name="New password"
              value={next}
              onChange={(s) => {
                change(s)
                showError('')
              }}
            />
            <Password
              name="Confirm new password"
              value={repeat}
              onChange={(s) => {
                setRepeat(s)
                showError('')
              }}
            />
            {passwordError && !replacing && <InlineAlert>{passwordError}</InlineAlert>}
            <button className="primary" disabled={!next || !repeat || !!busy}>
              Change password
            </button>
          </form>
          <button
            className="filter"
            disabled={!!busy}
            onClick={() => {
              showError('')
              setReplacing(true)
            }}
          >
            <KeyRound /> Replace recovery code
          </button>
          {replacing && (
            <Modal
              title="Replace recovery code?"
              close={() => {
                if (!busy) {
                  current('')
                  setReplacing(false)
                  showError('')
                }
              }}
            >
              <p>
                The existing recovery code will stop working and your other sessions will be signed out.
                Verify your password to continue.
              </p>
              <Password name="Current password" value={pass} onChange={current} />
              {passwordError && <InlineAlert>{passwordError}</InlineAlert>}
              <div className="decision">
                <button
                  className="filter"
                  disabled={!!busy}
                  onClick={() => {
                    current('')
                    setReplacing(false)
                    showError('')
                  }}
                >
                  Cancel
                </button>
                <button className="primary" disabled={!pass || !!busy} onClick={() => security(true)}>
                  Replace code
                </button>
              </div>
            </Modal>
          )}
        </div>
        <div className="panel">
          <h3>Reminders</h3>
          <Toggle
            label="Show upcoming dates in the app"
            on={reminders}
            change={() => setReminders(!reminders)}
          />
          <label>
            Days ahead
            <input
              type="number"
              min={0}
              max={365}
              value={days}
              onChange={(e) => setDays(+e.target.value)}
            />
          </label>
          <button
            className="filter"
            disabled={!!busy}
            onClick={() =>
              run('dates', async () => {
                await save({ days, reminders })
                notify('Reminders saved')
              })
            }
          >
            Save reminders
          </button>
        </div>
        <div className="panel">
          <h3>Data and backup</h3>
          <p className="desc">
            Export your journal as JSON, or download a ZIP with all your media. Keep the files private.
          </p>
          <button className="filter" onClick={() => backup(false)} disabled={!!busy}>
            <Download />
            Export JSON
          </button>
          <button className="filter" onClick={() => backup(true)} disabled={!!busy}>
            <Download />
            {busy === 'backup' ? 'Preparing…' : 'Download full backup'}
          </button>
        </div>
        <div className="stack account-extras full">
          <InstallApp />
          <section className="panel">
            <div className="line wrap">
              <h3>Help and feedback</h3>
              <button className="filter" onClick={() => show({ type: 'inbox' })}>
                View inbox <ArrowRight />
              </button>
            </div>
            <p className="desc">
              Send a suggestion or tell us what went wrong. Replies appear in your inbox.
            </p>
            <ContactButtons />
          </section>
        </div>
        <button className="filter" onClick={() => go('customize#feedback')}>
          Alerts, sounds and animations <ArrowRight />
        </button>
        <button className="filter" onClick={() => go('customize')}>
          Customize my space <ArrowRight />
        </button>
      </div>
      {code && (
        <Modal title="Security updated" close={() => setCode('')}>
          <Code code={code} finish={() => setCode('')} />
        </Modal>
      )}
    </>
  )
}
