// A visit ends when this document is discarded or hidden. Never persist this key.
let grant = ''
let generation = 0
const worker = import.meta.env.MODE === 'viewer' ? undefined : navigator.serviceWorker
worker?.addEventListener('message', (event) => {
  if (event.data === 'aurel-media' && event.source === worker.controller)
    event.ports[0]?.postMessage(document.hidden ? '' : grant)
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
export async function beginVisit(value: string, started: number) {
  if (ready) await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 4000))])
  if (started !== generation || document.hidden) throw Error('Unlock again to continue.')
  grant = value
}
export function endVisit(revoke: boolean) {
  const headers = privateHeaders()
  const active = !!grant
  grant = ''
  generation++
  if (active && revoke)
    void fetch('/api/auth/lock', {
      method: 'POST',
      headers: { 'X-Aurel': 'web', ...headers },
      keepalive: true,
    }).catch(() => {})
}
