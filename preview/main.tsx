import { useEffect, useState, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  PanelLeft,
  Plus,
  Search,
  Star,
  Layers3,
  Images,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Sun,
  Moon,
  X,
  Menu,
  MapPin,
  Check,
  CircleCheck,
  ChevronRight,
  ArrowDownToLine,
  Info,
  Pencil,
  Folder,
  RotateCcw,
} from 'lucide-react'
import { categories, examples, type Entry, states, indicators, sample } from './ideas'
import './review.css'

const views = ['My bucket list', 'Starred', 'Gallery']
const icons = [Layers3, Star, Images]
const tabFilters = [-1, 1, 2, 3]
const palette = ['background', 'surface', 'card', 'border', 'muted', 'primary']

function Cover({ index }: { index: number }) {
  return (
    <div aria-hidden="true" className={'photo photo-' + index}>
      <i />
    </div>
  )
}

function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <motion.div
        className="sheet"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <div className="line">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}

function Identity() {
  return (
    <>
      <div className="word">
        <img className="logo" src="/branding/logo.svg" alt="Aurel" />
      </div>
      <div className="colors">
        {palette.map((key) => (
          <div key={key}>
            <i style={{ background: 'var(--' + key + ')' }} />
            {getComputedStyle(document.documentElement)
              .getPropertyValue('--' + key)
              .trim()
              .toUpperCase()}
          </div>
        ))}
      </div>
      <div className="faces">
        <span>Manrope</span>DM Sans <small>IBM Plex Mono</small>
      </div>
      <div className="links">
        {[
          ['logo-on-dark', 'White logo'],
          ['logo-on-light', 'Black logo'],
          ['mark-on-dark', 'White icon'],
          ['mark', 'Black icon'],
          ['favicon', 'Favicon'],
          ['tokens', 'Theme tokens'],
        ].map(([src, title]) => (
          <a
            key={src}
            href={
              src === 'favicon'
                ? '/favicon/favicon.svg'
                : '/branding/' + src + (src === 'tokens' ? '.css' : '.svg')
            }
            download
          >
            {title}
            <ArrowDownToLine />
          </a>
        ))}
      </div>
      <p className="desc">
        This is a design preview. The examples and any edits you try here reset when you reload. Your theme
        stays on this browser.
      </p>
    </>
  )
}

function Review() {
  const reduce = useReducedMotion()
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('aurel.preview.v2') === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })
  const [items, setItems] = useState(examples)
  const [groups, setGroups] = useState(categories)
  const [view, setView] = useState(0)
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(-1)
  const [sort, setSort] = useState('Newest first')
  const [side, setSide] = useState(false)
  const [compact, setCompact] = useState(false)
  const [list, setList] = useState(false)
  const [sheet, setSheet] = useState('')
  const [draft, setDraft] = useState<Entry>(sample('Travel'))
  const search = useRef<HTMLInputElement>(null)
  const previousMenu = useRef<HTMLButtonElement>(null)
  const completed = items.filter((i) => i.status === 3).length
  const gallery = view === 2
  const dark = theme === 'dark'
  const scoped = items.filter(
    (i) =>
      (view !== 1 || i.star) &&
      (!category || i.category === category) &&
      [i.title, i.note, i.place, i.category].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  const shown = scoped.filter((i) => status === -1 || i.status === status)
  if (sort === 'A to Z') shown.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'Oldest first') shown.reverse()
  const filterCount = Number(sort !== 'Newest first') + Number(!tabFilters.includes(status))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('aurel.preview.v2', theme)
    } catch {
      /* memory only */
    }
  }, [theme])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !sheet) {
        setSide(false)
        if (document.activeElement === search.current) setQuery('')
      }
      if (!sheet && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (search.current?.closest('[inert]')) {
          setSide(false)
          requestAnimationFrame(() => search.current?.focus())
        } else search.current?.focus()
      }
    }
    const desktop = matchMedia('(min-width:961px)')
    const handleWidth = () => setSide(false)
    desktop.addEventListener('change', handleWidth)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      desktop.removeEventListener('change', handleWidth)
    }
  }, [sheet])
  function navigate(index: number, group = '') {
    setCategory(group)
    setView(index)
    setQuery('')
    setSide(false)
    setStatus(-1)
    window.scrollTo(0, 0)
  }
  function save(entry: Entry) {
    setItems((current) =>
      entry.id
        ? current.map((i) => (i.id === entry.id ? entry : i))
        : [{ ...entry, id: Date.now() }, ...current],
    )
    setSheet('')
  }
  function open(entry: Entry) {
    setDraft(entry)
    setSheet(entry.id ? 'Item details' : 'Add item')
  }
  function reset() {
    setQuery('')
    setStatus(-1)
    setCategory('')
    setView(0)
    setSort('Newest first')
  }
  const switcher = (
    <button
      className="icon theme"
      title={dark ? 'Light mode' : 'Dark mode'}
      aria-label={dark ? 'Light mode' : 'Dark mode'}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  )
  const logo = <img className="logo" src={'/branding/logo-on-' + theme + '.svg'} alt="Aurel" />
  const cls = (active: boolean) => (active ? 'selected' : '')
  const toggleStar = (entry: Entry) =>
    setItems((current) => current.map((i) => (i.id === entry.id ? { ...entry, star: !entry.star } : i)))
  const collapse = () => {
    if (side) {
      setSide(false)
      previousMenu.current?.focus()
    } else setCompact(!compact)
  }

  return (
    <div className={'layout' + (compact ? ' compact' : '') + (side ? ' expanded' : '')}>
      {side && <button aria-label="Dismiss menu" className="backdrop" onClick={collapse} />}
      <aside>
        <div className="brand">
          <button className="brand-link" aria-label="All items" onClick={() => navigate(0)}>
            {logo}
          </button>
          <button
            className="icon"
            onClick={collapse}
            aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <PanelLeft />
          </button>
        </div>
        <nav aria-label="Collection">
          {views.map((v, i) => {
            const Icon = icons[i]
            return (
              <button
                key={v}
                title={v}
                aria-label={v}
                className={cls(!category && view === i)}
                onClick={() => navigate(i)}
              >
                <Icon />
                <span>{v}</span>
                {i !== 2 && <small>{i === 0 ? items.length : items.filter((t) => t.star).length}</small>}
              </button>
            )
          })}
        </nav>
        <div className="caption">
          <span>Categories</span>
          <button
            aria-label="Add category"
            className="icon"
            onClick={() => {
              setSide(false)
              setSheet('Add category')
            }}
          >
            <Plus />
          </button>
        </div>
        <nav className="categories" aria-label="Categories">
          {groups.map(({ name, icon: Icon }) => (
            <button
              key={name}
              title={name}
              aria-label={name}
              className={cls(category === name)}
              onClick={() => navigate(0, name)}
            >
              <Icon />
              <span>{name}</span>
              <small>{items.filter((i) => i.category === name).length}</small>
            </button>
          ))}
        </nav>
        <div className="bottom">
          <div className="progress">
            <div className="line">
              <span>List progress</span>
              <small>{Math.round((completed * 100) / (items.length || 1))}%</small>
            </div>
            <div className="track">
              <motion.div animate={{ width: (completed * 100) / (items.length || 1) + '%' }} />
            </div>
            <p>
              {completed} of {items.length} completed
            </p>
          </div>
          <button
            className="about"
            title="Design preview"
            aria-label="Design preview"
            onClick={() => {
              setSide(false)
              setSheet('Design preview')
            }}
          >
            <Info />
            <span>Design preview</span>
            <ChevronRight />
          </button>
        </div>
      </aside>
      <main inert={side || undefined}>
        <div className="top">
          <button
            ref={previousMenu}
            className="icon mobile"
            onClick={() => setSide(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
          <div className="phone-brand">{logo}</div>
          <div className="search">
            <Search />
            <input
              ref={search}
              type="search"
              aria-label="Search your list"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your list…"
            />
            {!query && <kbd>Ctrl K</kbd>}
          </div>
          {switcher}
        </div>
        <div className="content">
          <div className="line heading">
            <h1>{category || views[view]}</h1>
            <motion.button
              className="primary"
              whileTap={{ scale: 0.97 }}
              onClick={() => open(sample(category || groups[0].name))}
            >
              <Plus /> Add item
            </motion.button>
          </div>
          <div className="filters">
            <div className="tabs">
              {[...tabFilters, ...(!tabFilters.includes(status) ? [status] : [])].map((n) => (
                <button
                  className={cls(status === n)}
                  key={n}
                  onClick={() => setStatus(n)}
                  aria-pressed={status === n}
                >
                  {n === -1 ? 'All items' : states[n]}
                  <small>{scoped.filter((i) => n === -1 || i.status === n).length}</small>
                  {status === n && <motion.i layoutId="active" transition={{ duration: 0.22 }} />}
                </button>
              ))}
            </div>
            <div className="actions">
              <button className="filter" onClick={() => setSheet('Filter and sort')}>
                <SlidersHorizontal />
                Filters{filterCount ? ' (' + filterCount + ')' : ''}
              </button>
              {!gallery && (
                <div className="segment">
                  {[LayoutGrid, List].map((Icon, i) => (
                    <button
                      className={cls(list === !!i)}
                      key={i}
                      onClick={() => setList(!!i)}
                      aria-label={i ? 'List view' : 'Grid view'}
                      aria-pressed={list === !!i}
                    >
                      <Icon />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <section
            aria-label="Entries"
            className={'entries ' + (gallery ? 'gallery' : list ? 'list' : 'grid')}
          >
            {shown.map((item, i) => {
              const Cat = groups.find((g) => g.name === item.category)?.icon || Folder
              const Status = indicators[item.status]
              return (
                <motion.article
                  key={item.id}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.23, delay: i < 8 ? i * 0.035 : 0 }}
                >
                  <button className="entry" onClick={() => open(item)} aria-label={item.title}>
                    <Cover index={item.photo} />
                    <span className="tag">
                      <Cat />
                      {item.category}
                    </span>
                    <span className="details">
                      <strong>{item.title}</strong>
                      <span className="meta">
                        <Status />
                        {states[item.status]}
                        {item.place && (
                          <>
                            <i />
                            <MapPin />
                            {item.place}
                          </>
                        )}
                      </span>
                    </span>
                  </button>
                  <button
                    className={'star ' + (item.star ? 'filled' : '')}
                    aria-pressed={item.star}
                    aria-label={(item.star ? 'Unstar ' : 'Star ') + item.title}
                    onClick={() => toggleStar(item)}
                  >
                    <Star />
                  </button>
                </motion.article>
              )
            })}
          </section>
          {!shown.length && (
            <div className="empty">
              <Layers3 />
              <h2>{query || status !== -1 ? 'No matches' : 'Nothing here yet'}</h2>
              <button className="filter" onClick={reset}>
                <RotateCcw /> Show all items
              </button>
            </div>
          )}
        </div>
      </main>
      {sheet && (
        <Sheet title={sheet} close={() => setSheet('')}>
          {sheet === 'Design preview' ? (
            <Identity />
          ) : sheet === 'Filter and sort' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                setStatus(Number(data.get('status')))
                setSort(String(data.get('sort')))
                setSheet('')
              }}
            >
              <label>
                Status
                <select name="status" defaultValue={status}>
                  <option value={-1}>All items</option>
                  {states.map((s, i) => (
                    <option value={i} key={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Sort by
                <select name="sort" defaultValue={sort}>
                  {['Newest first', 'Oldest first', 'A to Z'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <div className="line">
                <button
                  type="button"
                  onClick={() => {
                    setSort('Newest first')
                    setStatus(-1)
                    setSheet('')
                  }}
                >
                  Reset
                </button>
                <button className="primary">Apply</button>
              </div>
            </form>
          ) : sheet === 'Add category' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const input = e.currentTarget.elements.namedItem('group') as HTMLInputElement
                const name = input.value.trim()
                if (!name || groups.some((g) => g.name.toLowerCase() === name.toLowerCase())) {
                  input.setCustomValidity('Enter a new category name.')
                  input.reportValidity()
                  return
                }
                setGroups([...groups, { name, icon: Folder }])
                setSheet('')
                navigate(0, name)
              }}
            >
              <label>
                Category name
                <input
                  name="group"
                  required
                  maxLength={32}
                  onInput={(e) => e.currentTarget.setCustomValidity('')}
                />
              </label>
              <p className="desc">Preview only. Changes reset on reload.</p>
              <button className="primary">Add category</button>
            </form>
          ) : sheet === 'Item details' ? (
            <>
              <div className="cover">
                <Cover index={draft.photo} />
              </div>
              <div>
                <p className="desc">
                  {[draft.category, draft.place, states[draft.status]].filter(Boolean).join('  ·  ')}
                </p>
                <h2>{draft.title}</h2>
              </div>
              {draft.note && <p>{draft.note}</p>}
              <div className="line">
                <button className="filter" onClick={() => setSheet('Edit item')}>
                  <Pencil />
                  Edit
                </button>
                <button
                  className="primary"
                  onClick={() => save({ ...draft, status: draft.status === 3 ? 0 : 3 })}
                >
                  <CircleCheck />
                  {draft.status === 3 ? 'Reopen' : 'Mark completed'}
                </button>
              </div>
            </>
          ) : sheet === 'Remove item' ? (
            <>
              <p>Remove “{draft.title}” from this preview?</p>
              <div className="line">
                <button onClick={() => setSheet('Edit item')}>Cancel</button>
                <button
                  className="primary"
                  onClick={() => {
                    setItems(items.filter((i) => i.id !== draft.id))
                    setSheet('')
                  }}
                >
                  Remove
                </button>
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!draft.title.trim()) return
                save({ ...draft, title: draft.title.trim() })
                reset()
              }}
            >
              <label>
                Title
                <input
                  autoFocus
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="What do you want to do?"
                  maxLength={90}
                  required
                  pattern=".*\S.*"
                />
              </label>
              <div className="pair">
                <label>
                  Category
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  >
                    {groups.map((g) => (
                      <option key={g.name}>{g.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Status
                  <select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: Number(e.target.value) })}
                  >
                    {states.map((v, i) => (
                      <option key={v} value={i}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Location
                <input
                  value={draft.place}
                  maxLength={50}
                  onChange={(e) => setDraft({ ...draft, place: e.target.value })}
                />
              </label>
              <label>
                Notes
                <textarea
                  rows={2}
                  value={draft.note}
                  maxLength={1000}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                />
              </label>
              <div className="picks">
                {examples.map((i) => (
                  <button
                    aria-label={'Cover ' + i.title}
                    type="button"
                    key={i.id}
                    onClick={() => setDraft({ ...draft, photo: i.photo })}
                  >
                    <Cover index={i.photo} />
                    {draft.photo === i.photo && <Check />}
                  </button>
                ))}
              </div>
              <p className="desc">Design preview only. Changes reset on reload.</p>
              <div className="line">
                {draft.id !== 0 && (
                  <button type="button" onClick={() => setSheet('Remove item')}>
                    Remove
                  </button>
                )}
                <button className="primary">{draft.id ? 'Save changes' : 'Add item'}</button>
              </div>
            </form>
          )}
        </Sheet>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <Review />
  </MotionConfig>,
)
