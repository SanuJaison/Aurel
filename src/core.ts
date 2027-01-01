import { create } from 'zustand'
import { QueryClient, useQuery } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import type { Category, Prefs, User, Item, Summary, Asset, Locked } from './shared'
import { beginVisit, endVisit, hasAccess, privateHeaders, visit } from './privacy'
import { clearFeedback } from './signals'
export * from './shared'
export { notify, confirmAction } from './signals'
export const cache = new QueryClient({
  defaultOptions: {
    queries: { networkMode: 'always', staleTime: 30000, retry: false, refetchOnWindowFocus: false },
  },
})
// Only the dedicated viewer build uses the admin API. An ordinary URL cannot enable it.
export const reviewing = import.meta.env.MODE === 'viewer'
const owner = reviewing ? new URLSearchParams(location.search).get('user') : null
if (reviewing && (!owner || !/^[a-f0-9]{24}$/.test(owner) || window.parent === window))
  throw Error('Open this space through Aurel Admin.')
const prefix = reviewing ? '/api/admin/users/' + owner + '/' : '/api/'
const revisions = new Map<string, number>()
export function refreshAsset(id: string) {
  revisions.set(id, Date.now())
}
export function pathFor(id: string) {
  return prefix + 'media/' + id + (revisions.has(id) ? '?v=' + revisions.get(id) : '')
}

// Rasterize locally so an uploaded logo is always inert when served as a media file.
export async function prepareFile(file: File): Promise<File> {
  if (file.type !== 'image/svg+xml' && !/\.svg$/i.test(file.name)) return file
  if (file.size > 5 * 1024 * 1024) throw Error('Choose an SVG smaller than 5 MB.')
  const url = URL.createObjectURL(new Blob([file], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(4, 2048 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
    if (!blob) throw Error()
    return new File([blob], file.name.replace(/\.svg$/i, '') + '.png', { type: 'image/png' })
  } catch {
    throw Error('Unable to render this SVG. Try exporting it as a PNG.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
export async function api<T>(
  path: string,
  method = 'GET',
  data?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const started = visit()
  const form = data instanceof FormData
  if (
    reviewing &&
    (method !== 'GET' ||
      !/^(?:auth\/me|dashboard\/(?:summary|recent|upcoming)|categories|items|media)(?:\?|$)/.test(path))
  )
    throw Error('This space is read-only.')
  const res = await fetch(prefix + (reviewing ? 'space/' : '') + path, {
    method,
    signal,
    headers: {
      'X-Aurel': reviewing ? 'admin' : 'web',
      ...privateHeaders(),
      ...(!form && data ? { 'Content-Type': 'application/json' } : {}),
    },
    body: form ? data : data ? JSON.stringify(data) : undefined,
  }).catch(() => {
    throw Error(
      navigator.onLine
        ? 'Couldn’t reach the backend. Try again.'
        : 'You’re offline. Check your connection and try again.',
    )
  })
  if (started !== visit()) throw Error('Your space is locked.')
  if (res.status === 204) return undefined as T
  const json = await res.json().catch(() => null)
  if (started !== visit()) throw Error('Your space is locked.')
  if (!res.ok || !json) {
    if (reviewing && [401, 423].includes(res.status))
      window.parent.postMessage('aurel-session-ended', location.origin)
    if (res.status === 423 && json?.data?.locked) clearVisit(json.data)
    if (
      res.status === 401 &&
      ![
        'auth/login',
        'auth/reset',
        'auth/recover',
        'auth/register',
        'auth/password',
        'auth/code',
        'auth/profile',
      ].includes(path)
    ) {
      clearVisit(null)
    }
    throw Error(json?.error?.message || 'The service is unavailable. Please try again.')
  }
  if (path.startsWith('auth/') && json.data?.grant)
    await beginVisit(json.data.grant, started, json.data.reload)
  return json.data
}
export const send = <T>(path: string, data: unknown, method = 'POST') => api<T>(path, method, data)
export async function upload(files: File[], type = 'media') {
  const form = new FormData()
  for (const f of files) form.append('files', await prepareFile(f))
  const added = await send<Asset[]>('media/upload?type=' + type, form)
  await cache.invalidateQueries({ queryKey: ['library'] })
  return added
}
export type Modal =
  | { type: 'item' | 'detail'; item?: Item; category?: string }
  | { type: 'category'; category?: Category }
  | { type: 'inbox'; section?: 'feedback' | 'problem' }
  | { type: 'alerts' | 'settings' | 'logout' }
  | null
interface UI {
  modal: Modal
  show: (m: Modal) => void
  live: boolean
  draft: Prefs | null
  preview: (p: Prefs | null) => void
  search: string
  find: (s: string) => void
}
export const useUI = create<UI>((set) => ({
  modal: null,
  show: (modal) => set({ modal }),
  live: true,
  draft: null,
  preview: (draft) => set({ draft }),
  search: '',
  find: (search) => set({ search }),
}))
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Please try again.')
export const show = (m: Modal) => useUI.getState().show(m)
export const bust = () => cache.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
export function useData<T>(key: string, path: string, enabled = true) {
  return useQuery<T>({
    queryKey: [key, path],
    queryFn: ({ signal }) => api<T>(path, 'GET', undefined, signal),
    enabled,
  })
}
export const useAssets = () => useData<Asset[]>('library', 'media')
export const useItems = (path: string) => useData<Item[]>('dashboard', 'dashboard/' + path)
export const sorted = <T extends string>(items: T[], order: string[]) =>
  Array.from(new Set([...(order.filter((k) => items.includes(k as T)) as T[]), ...items]))
export const unique = (values: string[]) => Array.from(new Set(values.filter(Boolean)))
export const classes = (...args: (string | undefined | false)[]) => args.filter(Boolean).join(' ')
export function dateLabel(value: string, style: Prefs['timeFormat'] = 'Medium') {
  if (!value) return ''
  const d = new Date(value.length === 10 ? value + 'T12:00:00' : value)
  return d.toLocaleDateString(undefined, {
    dateStyle: style === 'Short' ? 'short' : style === 'Long' ? 'long' : 'medium',
  })
}
export const Context = createContext<{
  user: User
  p: Prefs
  categories: Category[]
  reorderCategories: (ids: string[]) => void
  summary: Summary
  save: (p: Partial<Prefs>, commitDesign?: boolean) => Promise<void>
  go: (key: string) => void
  title: (k: string, def?: string) => string
}>(null!)
export const useSpace = () => useContext(Context)
export const updateUser = (user: User | Locked) => cache.setQueryData(['me'], user)
export function clearVisit(next: Locked | null, revoke = false) {
  endVisit(revoke)
  clearFeedback()
  revisions.clear()
  useUI.setState({ draft: null, search: '', live: true, modal: null })
  void cache.cancelQueries()
  cache.setQueryData(['me'], next)
  cache.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
}
const tabs = !reviewing && 'BroadcastChannel' in window ? new BroadcastChannel('aurel-visit') : null
tabs?.addEventListener('message', ({ data }) => {
  if (data === 'locked') hideSpace(false)
  if (data === 'logout') clearVisit(null)
})
function hideSpace(revoke: boolean) {
  const user = cache.getQueryData<User | Locked>(['me'])
  if (!user || 'locked' in user || !hasAccess()) return
  clearVisit({ locked: true, method: user.lockMethod }, revoke)
}
export function lockNow() {
  hideSpace(true)
  tabs?.postMessage('locked')
}
export function leavePage() {
  hideSpace(false)
}
export function signedOut() {
  clearVisit(null)
  tabs?.postMessage('logout')
}
export async function privateFile(id: string) {
  const started = visit()
  const response = await fetch(pathFor(id), { headers: privateHeaders() })
  if (!response.ok) throw Error('One file could not be downloaded. Try again.')
  const blob = await response.blob()
  if (started !== visit() || (!reviewing && !hasAccess())) throw Error('Your space is locked.')
  return blob
}
export const blank = (categoryId: string, currency: string) => ({
  title: '',
  description: '',
  categoryId,
  notes: '',
  tags: [],
  status: 'Not started',
  priority: 'Medium',
  starred: false,
  cover: -2,
  coverImage: '',
  location: '',
  targetDate: '',
  completedAt: '',
  estimatedBudget: null,
  currency,
  media: [],
  referenceLinks: [],
  fields: [],
})
