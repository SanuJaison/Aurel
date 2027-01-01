import { create } from 'zustand'
import type { Feedback, Prefs } from './shared'

export type Severity = 'success' | 'info' | 'warning' | 'error'
export type Notice = { id: number; message: string; kind: Severity; preview?: Prefs }
type Question = {
  title: string
  description: string
  action: string
  danger?: boolean
  preview?: Prefs
  answer: (result: boolean) => void
}
type Signals = { notice: Notice | null; question: Question | null }
export const useSignals = create<Signals>(() => ({ notice: null, question: null }))
let sequence = 0
export function notify(message: string, kind: Severity = 'success', preview?: Prefs) {
  useSignals.setState({ notice: { id: ++sequence, message, kind, preview } })
}
export function confirmAction(
  title: string,
  description: string,
  action: string,
  danger = false,
  preview?: Prefs,
) {
  if (useSignals.getState().question) return Promise.resolve(false)
  return new Promise<boolean>((resolve) => {
    const answer = (yes: boolean) => {
      useSignals.setState({ question: null })
      resolve(yes)
    }
    useSignals.setState({ question: { title, description, action, danger, answer, preview } })
  })
}
export function dismiss(id: number) {
  if (useSignals.getState().notice?.id === id) useSignals.setState({ notice: null })
}

let audio: AudioContext | undefined
let clip: HTMLAudioElement | undefined
let cutoff = 0
export function clearFeedback() {
  clip?.pause()
  clearTimeout(cutoff)
  useSignals.getState().question?.answer(false)
  useSignals.setState({ notice: null })
}
// Unlock only in response to interaction. Never change the device's sound settings.
export function unlock() {
  if (typeof AudioContext === 'undefined') return
  try {
    if (!audio) audio = new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch {
    /* Visual feedback remains available without audio. */
  }
}
export function playCue(f: Feedback, kind: Severity, preview = false) {
  if (!f.volume || (!preview && (!f.sound || !f.soundEvents.includes(kind) || document.hidden))) return
  clearTimeout(cutoff)
  clip?.pause()
  if (f.tone === 'Custom' && f.clip && navigator.onLine) {
    clip = new Audio('/api/media/' + f.clip)
    clip.volume = f.volume / 100
    const current = clip
    void current
      .play()
      .then(() => {
        if (current === clip) cutoff = window.setTimeout(() => current.pause(), 1800)
      })
      .catch(() => {
        if (preview) notify('This sound couldn’t play. Try a different file.', 'error')
      })
    return
  }
  if (!audio || audio.state !== 'running') return
  const ctx = audio
  const scale = { success: 1, info: 0.85, warning: 0.68, error: 0.5 }[kind]
  const [base, end, length] =
    f.tone === 'Click'
      ? [670, 390, 0.085]
      : f.tone === 'Drop'
        ? [420, 850, 0.19]
        : f.tone === 'Chime'
          ? [890, 865, 0.43]
          : [1120, 1090, 0.26]
  const now = ctx.currentTime
  for (const [ratio, gain] of [
    [1, 1],
    [2.08, 0.16],
  ]) {
    const oscillator = ctx.createOscillator(),
      envelope = ctx.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(base * scale * ratio, now)
    oscillator.frequency.exponentialRampToValueAtTime(end * scale * ratio, now + length)
    envelope.gain.setValueAtTime(0.0001, now)
    envelope.gain.exponentialRampToValueAtTime((0.15 * gain * f.volume) / 100, now + 0.008)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + length)
    oscillator.connect(envelope).connect(ctx.destination)
    oscillator.start(now)
    oscillator.stop(now + length + 0.01)
  }
}
