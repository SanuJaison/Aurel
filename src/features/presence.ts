import { useEffect } from 'react'
import { send, type User } from '../core'

type Hints = {
  platform?: string
  getHighEntropyValues?: (keys: string[]) => Promise<{ platformVersion?: string; model?: string }>
}
async function deviceInfo() {
  const hints = (navigator as Navigator & { userAgentData?: Hints }).userAgentData
  const more = await Promise.race([
    hints?.getHighEntropyValues?.(['model', 'platformVersion']).catch(() => undefined),
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 1000)),
  ])
  return {
    scheme: matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark',
    platform: hints?.platform || navigator.platform,
    osVersion: more?.platformVersion,
    model: more?.model,
    language: navigator.language,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    touch: navigator.maxTouchPoints > 0,
    display: screen.width + ' × ' + screen.height,
    app: matchMedia('(display-mode: standalone)').matches ? 'Installed app' : 'Browser',
  }
}
export function usePresence(user: User | null) {
  const id = user?.id,
    device = user?.shareDevice !== false,
    network = user?.shareNetwork !== false
  useEffect(() => {
    if (!id || import.meta.env.MODE === 'viewer') return
    let closed = false
    let devicePending = device
    let locationPending = network
    let collecting = false
    let locating = false
    const controller = new AbortController()
    const visible = () => !closed && !document.hidden && navigator.onLine
    async function pulse(info: object) {
      if (!visible()) return false
      try {
        await send('account/presence', info)
        return true
      } catch {
        // The next visible heartbeat will retry an unconfirmed report.
        return false
      }
    }
    async function reportDevice() {
      if (collecting) return
      collecting = true
      const details = devicePending && (await deviceInfo().catch(() => undefined))
      const sent = await pulse(details ? { device: details } : {})
      if (details && sent) devicePending = false
      collecting = false
    }
    async function reportNetwork() {
      if (!locationPending || locating) return
      locating = true
      const timeout = new AbortController()
      const timer = setTimeout(() => timeout.abort(), 8000)
      const abort = () => timeout.abort()
      controller.signal.addEventListener('abort', abort)
      try {
        const r = await fetch('/api/network', {
          signal: timeout.signal,
          cache: 'no-store',
          credentials: 'omit',
        })
        const place = r.ok && (await r.json())
        if (place?.country && (await pulse({ network: place }))) locationPending = false
      } catch {
        // Location availability must never block device reporting.
      } finally {
        clearTimeout(timer)
        controller.signal.removeEventListener('abort', abort)
        locating = false
      }
    }
    function beat() {
      if (!visible()) return
      void reportDevice()
      void reportNetwork()
    }
    function refresh() {
      devicePending = device
      locationPending = network
      beat()
    }
    beat()
    const timer = setInterval(beat, 30000)
    const scheme = matchMedia('(prefers-color-scheme: light)')
    scheme.addEventListener('change', refresh)
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', beat)
    return () => {
      closed = true
      controller.abort()
      clearInterval(timer)
      scheme.removeEventListener('change', refresh)
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', beat)
    }
  }, [id, device, network])
}
