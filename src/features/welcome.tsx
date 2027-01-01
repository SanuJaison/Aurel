import { useEffect, useMemo, useState } from 'react'
import { DesignPicker } from './design'
import { z } from 'zod'
import { MotionConfig } from 'framer-motion'
import { ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react'
import { Modal } from '../components/ui'
import { emptyPrefs, preferencesSchema, type Locked } from '../core'
import { useAppearance } from './customize'
import { ModePicker, Range, SurfacePicker } from './themes'
import { Auth } from './account'
import { LockScreen } from './lock'

const scenes = [
  ['travel', 'Row across an alpine lake'],
  ['forest', 'Walk through a sunlit forest'],
  ['tokyo', 'Explore the city at night'],
  ['summit', 'Hike above the valley'],
  ['glass', 'Liquid silver'],
] as const

// Only public scene numbers and display preferences belong on a shared sign-in screen.
const key = 'aurel.welcome.appearance'
const appearance = preferencesSchema
  .pick({
    design: true,
    parts: true,
    mode: true,
    glassBlur: true,
    glassOpacity: true,
    radius: true,
    buttonRadius: true,
  })
  .extend({
    scene: z
      .number()
      .int()
      .min(0)
      .max(scenes.length - 1)
      .default(0),
    seconds: z.number().int().min(4).max(60).default(8),
    backdropOpacity: preferencesSchema.shape.backdropOpacity.default(100),
  })
const defaults = appearance.parse({})
type Appearance = z.infer<typeof appearance>
function readAppearance() {
  try {
    return appearance.parse(JSON.parse(localStorage.getItem(key) || '{}'))
  } catch {
    return defaults
  }
}

export function Welcome({ locked }: { locked: Locked | null }) {
  const [saved, setSaved] = useState(readAppearance)
  const [draft, setDraft] = useState<Appearance | null>(null)
  const [storageError, setStorageError] = useState(false)
  const p = draft ?? saved
  const {
    mode: colorMode,
    design,
    parts,
    glassBlur,
    glassOpacity,
    radius,
    buttonRadius,
    backdropOpacity,
  } = p
  const settings = useMemo(
    () => ({
      ...emptyPrefs(),
      mode: colorMode,
      design,
      parts,
      glassBlur,
      glassOpacity,
      radius,
      buttonRadius,
      backdropOpacity,
    }),
    [colorMode, design, parts, glassBlur, glassOpacity, radius, buttonRadius, backdropOpacity],
  )
  const mode = useAppearance(settings)
  const [image, caption] = scenes[p.scene]
  const edit = (changes: Partial<Appearance>) => setDraft({ ...p, ...changes })
  const apply = (next: Appearance) => {
    setSaved(next)
    setDraft(null)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }
  const move = (by: number) => apply({ ...saved, scene: (p.scene + by + scenes.length) % scenes.length })

  // Only a deliberate choice changes the starting photo for the next visit.
  // Manual navigation, returning to the tab and closing preferences restart the interval.
  useEffect(() => {
    if (draft) return
    let timer: number
    function schedule() {
      window.clearTimeout(timer)
      if (!document.hidden) {
        timer = window.setTimeout(() => {
          setSaved((last) => ({ ...last, scene: (last.scene + 1) % scenes.length }))
        }, saved.seconds * 1000)
      }
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [draft, saved])

  return (
    <MotionConfig reducedMotion="user">
      <main className="access">
        <div className="scene" aria-hidden="true">
          {scenes.map(([name]) =>
            name === 'glass' ? (
              <div className="silver" key={name} data-active={image === name} />
            ) : (
              <img
                key={name}
                decoding="async"
                fetchPriority={image === name ? 'high' : 'low'}
                data-active={image === name}
                src={import.meta.env.BASE_URL + 'covers/' + name + '.webp'}
                alt=""
              />
            ),
          )}
        </div>
        <section className="welcome-card">
          <header className="line">
            <img className="logo" src={'/branding/logo-on-' + mode + '.svg'} alt="Aurel" />
            <button
              className="icon"
              aria-label="Sign-in appearance"
              title="Sign-in appearance"
              onClick={() => setDraft(saved)}
            >
              <SlidersHorizontal />
            </button>
          </header>
          {locked ? <LockScreen key={locked.method || 'setup'} method={locked.method} /> : <Auth />}
          {storageError && (
            <p role="status">This browser can only keep appearance changes for this visit.</p>
          )}
        </section>
        <div className="scene-controls" role="group" aria-label="Background photos">
          <button className="icon" aria-label="Previous background" onClick={() => move(-1)}>
            <ArrowLeft />
          </button>
          <div>
            <small>
              0{p.scene + 1} / 0{scenes.length}
            </small>
            <span key={image}>{caption}</span>
          </div>
          <button className="icon" aria-label="Next background" onClick={() => move(1)}>
            <ArrowRight />
          </button>
        </div>
        {draft && (
          <Modal title="Sign-in appearance" close={() => setDraft(null)}>
            <p className="desc">For sign-in, registration and app lock on this browser only.</p>
            <ModePicker value={draft.mode} change={(mode) => edit({ mode })} />
            <DesignPicker p={draft} edit={edit} />
            <SurfacePicker p={draft} edit={edit} />
            <div className="surface-picker stack">
              <Range
                label="Background intensity"
                value={p.backdropOpacity}
                unit="%"
                change={(backdropOpacity) => edit({ backdropOpacity })}
              />
              <Range
                label="Change background every"
                min={4}
                max={60}
                value={p.seconds}
                unit="s"
                change={(seconds) => edit({ seconds })}
              />
              <div className="pair">
                <Range label="Corners" max={38} value={p.radius} change={(radius) => edit({ radius })} />
                <Range
                  label="Button radius"
                  max={40}
                  value={p.buttonRadius}
                  change={(buttonRadius) => edit({ buttonRadius })}
                />
              </div>
            </div>
            <div className="decision">
              <button
                className="filter"
                disabled={JSON.stringify(draft) === JSON.stringify(defaults)}
                onClick={() => setDraft(defaults)}
              >
                Reset
              </button>
              <button className="filter" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button className="primary" onClick={() => apply(draft)}>
                Apply
              </button>
            </div>
          </Modal>
        )}
      </main>
    </MotionConfig>
  )
}
