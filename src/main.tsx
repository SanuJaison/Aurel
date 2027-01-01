import {useViewport} from './useViewport'
import { prepareReload, takeReloadTicket } from './privacy'
import { usePresence } from './features/presence'
import { useScrolling } from './hooks/useScrolling'
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createMemoryRouter,
  createBrowserRouter,
  RouterProvider,
  useNavigate,
  useLocation,
  Navigate,
} from 'react-router-dom'
import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import { motion, MotionConfig } from 'framer-motion'
import { Plus, Search, Sun, Moon, Monitor, Menu, PanelLeft, ChevronRight, X, LockKeyhole } from 'lucide-react'
import {
  api,
  cache,
  Context,
  useData,
  reviewing,
  useUI,
  send,
  updateUser,
  percent,
  sorted,
  notify,
  confirmAction,
  show,
  routes,
  message,
  pathFor,
  bust,
  type User,
  type Locked,
  lockNow,
  leavePage,
  type Summary,
  type Category,
  type Prefs,
  emptyPrefs,
} from './core'
import { Settings, Logout } from './features/account'
import { Inbox, Notifications } from './features/inbox'
import { WorkspaceBrand } from './components/brand'
import { Welcome } from './features/welcome'
import { Customize, useAppearance } from './features/customize'
import { Collection, Dashboard, Gallery, Alerts } from './features/collection'
import { Categories, CategoryForm } from './features/categories'
import { Details, ItemEditor } from './features/item'
import { navIcons, SymbolIcon } from './components/library'
import { Modal, Bar, Sortable } from './components/ui'
import { FeedbackHost, StatusScreen, Connection, useNetwork } from './components/feedback'
import { ModePicker, useMode } from './features/themes'
import './styles/app.css'
import './styles/feedback.css'
import './styles/covers.css'
import './styles/glass.css'
import './styles/design.css'
import './features/welcome.css'

function Sheets() {
  const modal = useUI((s) => s.modal)
  if (!modal) return null
  if (reviewing && modal.type !== 'detail' && modal.type !== 'alerts') return null
  if (modal.type === 'item') return <ItemEditor item={modal.item} category={modal.category} />
  if (modal.type === 'detail' && modal.item) return <Details item={modal.item} />
  if (modal.type === 'category') return <CategoryForm category={modal.category} close={() => show(null)} />
  if (modal.type === 'alerts') return <Alerts />
  if (modal.type === 'inbox') return <Inbox section={modal.section} />
  if (modal.type === 'logout') return <Logout />
  return null
}

function Workspace({ user, online }: { user: User; online: boolean }) {
  const { pathname, search: params } = useLocation(),
    navigate = useNavigate()
  const [section, id, extra] = pathname.replace(/\/$/, '').slice(1).split('/')
  const page = section === 'category' ? 'items' : section
  const draft = useUI((s) => s.draft),
    live = useUI((s) => s.live)
  const p = page === 'customize' && live && draft ? draft : user.preferences
  const [selection, setMode] = useState<Prefs['mode'] | null>(null)
  const [saving, wait] = useState(false)
  const [pendingOrder, setPendingOrder] = useState<string[] | null>(null)
  const mode = useAppearance(p)
  useScrolling(p)
  const search = useRef<HTMLInputElement>(null),
    drawer = useRef<HTMLElement>(null)
  const [value, set] = useState(''),
    [side, toggle] = useState(false),
    [compact, collapse] = useState(false)
  const query = useUI((s) => s.search),
    find = useUI((s) => s.find)
  const cat = useData<Category[]>('categories', 'categories'),
    totals = useData<Summary>('dashboard', 'dashboard/summary')
  const title = (k: string, def?: string) => p.labels[k] || def || routes[k as keyof typeof routes] || k
  const go = (key: string) => {
    toggle(false)
    find('')
    set('')
    show(null)
    navigate('/' + key)
  }
  const save = async (changes: Partial<Prefs>, commitDesign = false) => {
    // Edits elsewhere should never publish a pending design draft.
    const account = await send<User>('auth/preferences', { ...user.preferences, ...changes }, 'PUT')
    updateUser(account)
    const current = useUI.getState()
    if (current.draft && !commitDesign) current.preview({ ...current.draft, ...changes })
    // Appearance-only saves don't change any list, file or category data.
    if (account.preferences.days !== user.preferences.days) void bust()
  }
  useEffect(() => {
    const timeout = setTimeout(() => find(value), 190)
    return () => clearTimeout(timeout)
  }, [value])
  useEffect(() => {
    if (!query) set('')
  }, [query])
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    show(null)
    toggle(false)
  }, [pathname])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') {
        toggle(false)
        if (document.activeElement === search.current) {
          set('')
          find('')
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        toggle(false)
        if (!search.current) go('items')
        requestAnimationFrame(() => search.current?.focus())
      }
    }
    const watch = matchMedia('(min-width:961px)'),
      close = () => toggle(false)
    watch.addEventListener('change', close)
    window.addEventListener('keydown', key)
    return () => {
      watch.removeEventListener('change', close)
      window.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    if (side) drawer.current?.querySelector('button')?.focus()
  }, [side])
  if (!section && pathname === '/') return <Navigate to={'/' + p.home} replace />
  if ((totals.isError && !totals.data) || (cat.isError && !cat.data))
    return <StatusScreen p={p} screen={online ? 'server' : 'offline'} action={() => void bust()} />
  if (!cat.data || !totals.data) return <StatusScreen p={p} screen="loading" />
  const missing =
    extra !== undefined ||
    (section === 'category'
      ? !cat.data.some((c) => c.id === id)
      : id !== undefined || !Object.hasOwn(routes, section))
  const byId = new Map(cat.data.map((c) => [c.id, c]))
  const order = sorted([...byId.keys()], pendingOrder || p.categories)
  const categories = order.map((id) => byId.get(id)!)
  const reorderCategories = async (ids: string[]) => {
    if (reviewing || pendingOrder) return
    if (page === 'customize') {
      useUI.getState().preview({ ...(draft || user.preferences), categories: ids })
      return
    }
    if (
      p.feedback.confirmOrder &&
      !(await confirmAction(
        'Reorder categories?',
        'Use this order in Categories, the sidebar and your dashboard.',
        'Save order',
      ))
    )
      return
    setPendingOrder(ids)
    try {
      await save({ categories: ids })
      notify('Category order saved', 'info')
    } catch (e) {
      notify(message(e), 'error')
    } finally {
      setPendingOrder(null)
    }
  }
  const summary = totals.data
  const progress = percent(summary.finished, summary.total)
  const nav = sorted(Object.keys(routes), p.nav).filter((k) =>
    reviewing
      ? !['settings', 'customize'].includes(k) && (!p.hidden.includes(k) || k === 'items')
      : !p.hidden.includes(k) || ['settings', 'items', 'customize'].includes(k),
  )
  const logo = <WorkspaceBrand name={p.name} logo={p.logo} />
  const changeTheme = async () => {
    if (!selection || saving) return
    wait(true)
    try {
      if (page === 'customize') useUI.getState().preview({ ...(draft || user.preferences), mode: selection })
      else await save({ mode: selection })
      setMode(null)
      notify(page === 'customize' ? 'Mode staged in Customize' : 'Appearance updated')
    } catch (e) {
      notify(message(e), 'error')
    } finally {
      wait(false)
    }
  }
  return (
    <Context.Provider value={{ user, p, categories, reorderCategories, summary, save, go, title }}>
      <MotionConfig
        reducedMotion={p.motion === 'Reduced' ? 'always' : p.motion === 'Full' ? 'never' : 'user'}
      >
        <div
          className={
            'layout' +
            (compact ? ' compact' : '') +
            (side ? ' expanded' : '') +
            (p.wallpaper ? ' wallpaper' : '') +
            (p.columns ? ' custom-cols' : '')
          }
        >
          {side && <button className="backdrop" aria-label="Dismiss menu" onClick={() => toggle(false)} />}
          <aside ref={drawer}>
            <div className="brand">
              <button className="brand-link" aria-label="Home" onClick={() => go(p.home)}>
                {logo}
              </button>
              <button
                className="icon"
                aria-label={side ? 'Close menu' : compact ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => (side ? toggle(false) : collapse(!compact))}
              >
                {side ? <X /> : <PanelLeft />}
              </button>
            </div>
            <div className="rail-scroll">
              <nav aria-label="Pages">
                {nav.map((k) => (
                  <button
                    key={k}
                    aria-label={title(k)}
                    title={title(k)}
                    className={k === page && !id ? 'selected' : ''}
                    onClick={() => go(k)}
                  >
                    <SymbolIcon name={p.icons[k] || navIcons[k]} />
                    <span>{title(k)}</span>
                    {['items', 'starred', 'completed'].includes(k) && (
                      <small>
                        {k === 'items' ? summary.total : k === 'starred' ? summary.stars : summary.finished}
                      </small>
                    )}
                  </button>
                ))}
              </nav>
              <div className="caption">
                <span>{title('categories')}</span>
                {!reviewing && (
                  <button
                    className="icon"
                    aria-label="Add category"
                    onClick={() => {
                      toggle(false)
                      show({ type: 'category' })
                    }}
                  >
                    <Plus />
                  </button>
                )}
              </div>
              <nav className="categories" aria-label="Categories">
                <Sortable
                  className="rail-categories"
                  ids={order}
                  categoryName={(key) => byId.get(key)!.name}
                  change={reorderCategories}
                >
                  {(key) => {
                    const c = byId.get(key)!
                    return (
                      <button
                        className={id === c.id ? 'selected' : ''}
                        title={c.name}
                        aria-label={c.name}
                        onClick={() => go('category/' + c.id)}
                      >
                        <SymbolIcon name={c.icon} color={c.color} />
                        <span>{c.name}</span>
                        <small>{c.total}</small>
                      </button>
                    )
                  }}
                </Sortable>
              </nav>
            </div>
            <div className="bottom">
              {p.showProgress && (
                <div className="progress">
                  <div className="line">
                    <span>{title('progress', 'List progress')}</span>
                    <small>{progress}%</small>
                  </div>
                  <Bar value={progress} />
                  <p>
                    {summary.finished} of {summary.total} completed
                  </p>
                </div>
              )}
              <button
                className="about"
                aria-label="Account"
                onClick={() =>
                  reviewing ? window.parent.postMessage('aurel-profile', location.origin) : go('settings')
                }
              >
                {p.avatar ? (
                  <img className="avatar" alt="" src={pathFor(p.avatar)} />
                ) : (
                  <b className="avatar">{user.name.charAt(0).toUpperCase()}</b>
                )}
                <span>{user.name}</span>
                <ChevronRight />
              </button>
            </div>
          </aside>
          <main inert={side || undefined}>
            <div className="top">
              <button className="icon mobile" aria-label="Open menu" onClick={() => toggle(true)}>
                <Menu />
              </button>
              <div className="phone-brand">{logo}</div>
              <div className="search">
                <Search />
                <input
                  type="search"
                  ref={search}
                  aria-label="Search your list"
                  placeholder={title('search', 'Search your list…')}
                  value={value}
                  onChange={(e) => {
                    if (!['items', 'starred', 'completed', 'gallery'].includes(page)) navigate('/items')
                    set(e.target.value)
                  }}
                />
                {!value && <kbd>Ctrl K</kbd>}
              </div>
              <div className="tools">
                {!reviewing && (
                  <button className="icon" title="Lock now" aria-label="Lock now" onClick={lockNow}>
                    <LockKeyhole />
                  </button>
                )}
                <Notifications due={summary.due} reminders={p.reminders} />
                {!reviewing && (
                  <button
                    className="icon theme"
                    aria-label="Appearance mode"
                    title={'Appearance · ' + p.mode}
                    onClick={() => setMode(draft?.mode || p.mode)}
                  >
                    {p.mode === 'system' ? <Monitor /> : mode === 'dark' ? <Moon /> : <Sun />}
                  </button>
                )}
              </div>
            </div>
            <motion.div
              className="content"
              key={pathname + params}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18 }}
            >
              {missing || (reviewing && (page === 'settings' || page === 'customize')) ? (
                <StatusScreen p={p} screen="missing" action={() => go(p.home)} />
              ) : page === 'settings' ? (
                <Settings />
              ) : page === 'customize' ? (
                <Customize />
              ) : page === 'dashboard' ? (
                <Dashboard />
              ) : page === 'gallery' ? (
                <Gallery />
              ) : page === 'categories' ? (
                <Categories />
              ) : (
                <Collection category={id} page={page} />
              )}
            </motion.div>
          </main>
          <Sheets />
          {selection && (
            <Modal
              title="Appearance mode"
              close={() => {
                if (!saving) setMode(null)
              }}
            >
              <ModePicker value={selection} change={setMode} />
              <p className="desc">System follows your device. Your color themes stay the same.</p>
              <div className="decision">
                <button className="filter" disabled={saving} onClick={() => setMode(null)}>
                  Cancel
                </button>
                <button
                  className="primary"
                  disabled={saving || selection === (draft?.mode || p.mode)}
                  onClick={changeTheme}
                >
                  {saving ? 'Saving…' : page === 'customize' ? 'Use in draft' : 'Apply mode'}
                </button>
              </div>
            </Modal>
          )}
        </div>
      </MotionConfig>
    </Context.Provider>
  )
}
const defaults = emptyPrefs()
function Entry({ locked }: { locked: Locked | null }) {
  const { pathname } = useLocation(),
    navigate = useNavigate()
  const route = pathname.slice(1).replace(/\/$/, '')
  if (!locked && route && !Object.hasOwn(routes, route) && !/^category\/[a-f0-9]{24}$/.test(route))
    return <StatusScreen screen="missing" action={() => navigate('/', { replace: true })} />
  return <Welcome locked={locked} />
}
function App() {
  useViewport()
  const online = useNetwork()
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const ticket = !reviewing && takeReloadTicket()
      if (ticket) {
        const result = await send<{ user: User | Locked }>('auth/resume', { ticket }).catch(() => null)
        if (result) return result.user
      }
      return api<User | Locked | null>('auth/me')
    },
  })
  const session = me.data && !('locked' in me.data) ? me.data : null
  usePresence(reviewing ? null : session)
  const locked = me.data && 'locked' in me.data ? me.data : null
  useEffect(() => {
    const leave = (event: PageTransitionEvent) => {
      if (!prepareReload(event)) leavePage()
    }
    window.addEventListener('pagehide', leave)
    return () => window.removeEventListener('pagehide', leave)
  }, [])
  // Existing accounts may still have the older preference shape until the first save.
  const user =
    session && (session.preferences.design == null || !session.preferences.parts || session.preferences.glassBlur == null || !session.preferences.feedback)
      ? { ...session, preferences: { ...defaults, ...session.preferences } }
      : session
  const p = user?.preferences || defaults
  const initialMode = useMode('system')
  useLayoutEffect(() => {
    if (!user && (me.isPending || me.isError)) document.documentElement.dataset.theme = initialMode
  }, [user, me.isPending, me.isError, initialMode])
  return (
    <>
      {me.isPending ? (
        <StatusScreen screen="loading" />
      ) : me.isError && !user ? (
        <StatusScreen screen={online ? 'server' : 'offline'} action={() => void me.refetch()} />
      ) : user ? (
        <Workspace key={user.id} user={user} online={online} />
      ) : (
        <Entry locked={locked} />
      )}
      {!locked && <FeedbackHost p={p} />}
      {(!me.isError || user) && <Connection p={p} online={online} />}
    </>
  )
}
const router = (reviewing ? createMemoryRouter : createBrowserRouter)([{ path: '*', element: <App /> }])
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cache}>
    <RouterProvider router={router} />
  </QueryClientProvider>,
)
