import { useSyncExternalStore, useState } from 'react'
import { Download, Smartphone } from 'lucide-react'

interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
const listeners = new Set<() => void>()
const standalone = matchMedia('(display-mode: standalone)')
let installed = standalone.matches || !!(navigator as Navigator & { standalone?: boolean }).standalone
let request: InstallPrompt | undefined
const notify = () => listeners.forEach((fn) => fn())
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  request = event as InstallPrompt
  notify()
})
window.addEventListener('appinstalled', () => {
  installed = true
  request = undefined
  notify()
})
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
const status = () => (installed ? 'installed' : request ? 'available' : 'guide')

export function InstallApp() {
  const state = useSyncExternalStore(subscribe, status)
  const [help, show] = useState(false)
  async function install() {
    if (!request) return show(!help)
    const prompt = request
    request = undefined
    notify()
    try {
      await prompt.prompt()
      await prompt.userChoice
    } catch {
      show(true)
    }
  }
  return (
    <div className="panel">
      <h3>Aurel on this device</h3>
      <p className="desc">
        Open Aurel from your home screen. Your list and uploads require a connection and stay behind your
        app lock.
      </p>
      {state === 'installed' ? (
        <span className="tools">
          <Smartphone /> Installed
        </span>
      ) : (
        <button className="filter" type="button" onClick={install}>
          <Download />
          Install Aurel
        </button>
      )}
      {help && state === 'guide' && (
        <p className="desc" role="status">
          On iPhone or iPad, open Share in Safari and choose Add to Home Screen. In Chrome or Edge, open
          the browser menu and choose Install app or Add to Home screen when available.
        </p>
      )}
    </div>
  )
}
