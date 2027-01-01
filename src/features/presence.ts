import { useEffect } from 'react'
import { send, type User } from '../core'

type Hints = {
  platform?: string
  getHighEntropyValues?: (keys: string[]) => Promise<{ platformVersion?: string; model?: string }>
}
async function deviceInfo() {
  const hints = (navigator as Navigator & { userAgentData?: Hints }).userAgentData
  const more = await hints?.getHighEntropyValues?.(['model', 'platformVersion']).catch(() => undefined)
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
    const controller = new AbortController()
    function pulse(info: object = {}) {
      if (!closed && !document.hidden && navigator.onLine)
        void send('account/presence', info).catch(() => {})
    }
    const beat = () => pulse()
    async function start() {
      beat()
      const [details, location] = await Promise.all([
        device ? deviceInfo().catch(() => undefined) : undefined,
        network
          ? fetch('/api/network', { signal: controller.signal, cache: 'no-store', credentials: 'omit' })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          : null,
      ])
      if (details || location) pulse({ device: details, network: location })
    }
    void start()
    const timer = setInterval(beat, 30000)
    const scheme = matchMedia('(prefers-color-scheme: light)')
    scheme.addEventListener('change', start)
    window.addEventListener('online', start)
    return () => {
      closed = true
      controller.abort()
      clearInterval(timer)
      scheme.removeEventListener('change', start)
      window.removeEventListener('online', start)
    }
  }, [id, device, network])
}
