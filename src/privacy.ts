// Keep the actual unlock grant in memory. Only a disposable, cookie-bound
// ticket can cross a reload, and only inside this tab.
const key = 'aurel:refresh'
let reloadTicket = ''
export function takeReloadTicket() {
  try {
    const value = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    const navigation = performance.getEntriesByType('navigation')[0] as
      PerformanceNavigationTiming | undefined
    if (!value || navigation?.type !== 'reload') return
    const { ticket, at, url } = JSON.parse(value)
    if (url === location.href && Date.now() - at < 60000 && typeof ticket === 'string') return ticket
  } catch {
    // Storage can be disabled. In that case require a fresh unlock.
  }
}
export function prepareReload(event: PageTransitionEvent) {
  // Some browsers hide the document before pagehide, including on reload.
  if (!event.isTrusted || event.persisted || !grant || !reloadTicket) return false
  try {
    sessionStorage.setItem(key, JSON.stringify({ ticket: reloadTicket, at: Date.now(), url: location.href }))
    endVisit(false, true)
    return true
  } catch {
    return false
  }
}
let grant = ''
let generation = 0
const worker = import.meta.env.MODE === 'viewer' ? undefined : navigator.serviceWorker
worker?.addEventListener('message', (event) => {
  if (event.data === 'aurel-media' && event.source === worker.controller) event.ports[0]?.postMessage(grant)
})
const ready = worker
  ?.register('/media-worker.js')
  .then(() => worker.ready)
  .then(() => {
    if (worker.controller) return
    return new Promise<void>((resolve) =>
      worker.addEventListener('controllerchange', () => resolve(), { once: true }),
    )
  })
  .catch(() => {})

export const visit = () => generation
export const hasAccess = () => !!grant
export function privateHeaders(): Record<string, string> {
  return grant ? { 'X-Aurel-Unlock': grant } : {}
}
export async function beginVisit(value: string, started: number, ticket = '') {
  if (ready) await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 4000))])
  if (started !== generation) throw Error('Unlock again to continue.')
  grant = value
  reloadTicket = ticket
}
export function endVisit(revoke: boolean, reloading = false) {
  const headers = privateHeaders()
  const active = !!grant
  grant = ''
  reloadTicket = ''
  try {
    if (!reloading) sessionStorage.removeItem(key)
  } catch {
    // Storage may be unavailable in private browsing.
  }
  generation++
  if (active && revoke)
    void fetch('/api/auth/lock', {
      method: 'POST',
      headers: { 'X-Aurel': 'web', ...headers },
      keepalive: true,
    }).catch(() => {})
}
