import { InlineAlert } from '../components/feedback'
import { confirmAction } from '../signals'
import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Clock3,
  CircleCheck,
  CircleDashed,
  CircleDot,
  PauseCircle,
  Plus,
  Star,
  MapPin,
  LayoutGrid,
  List,
  Layers3,
  SlidersHorizontal,
  CalendarDays,
  Flag,
  ChevronRight,
  Upload,
  Trash2,
  Image as Picture,
  ArrowDownToLine,
} from 'lucide-react'
import {
  useSpace,
  reviewing,
  useUI,
  show,
  notify,
  api,
  send,
  prepareFile,
  refreshAsset,
  cache,
  privateFile,
  bust,
  message,
  dateLabel,
  useAssets,
  useItems,
  percent,
  statuses,
  priorities,
  unique,
  sorted,
  sorts,
  widgets,
  type Item,
  type Page,
  type Asset,
} from '../core'
import { SymbolIcon, AssetView, Library, types } from '../components/library'
import { Modal, Select, Sortable, Loading, Retry, Bar } from '../components/ui'
import { Cover, changeItem } from './item'

export function Add({ category }: { category?: string }) {
  const { title } = useSpace()
  if (reviewing) return null
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      className="primary"
      onClick={() => show({ type: 'item', category })}
    >
      <Plus />
      {title('add', 'Add item')}
    </motion.button>
  )
}
function Card({ entry, index }: { entry: Item; index: number }) {
  const { categories, p } = useSpace(),
    reduce = useReducedMotion()
  const cat = categories.find((c) => c.id === entry.categoryId)
  const Icon =
    [CircleDashed, Clock3, CircleDot, CircleCheck, PauseCircle][statuses.indexOf(entry.status)] ||
    CircleDashed
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 9 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '50px' }}
      transition={{ duration: 0.27, delay: (index % 6) * 0.03 }}
    >
      <button
        className="entry"
        onClick={() => show({ type: 'detail', item: entry })}
        aria-label={entry.title}
      >
        <Cover item={entry} />
        <span className="tag">
          <SymbolIcon name={cat?.icon} />
          {cat?.name}
        </span>
        <span className="details">
          <strong>{entry.title}</strong>
          {p.showMeta && (
            <span className="meta">
              <Icon />
              {entry.status}
              {entry.completedAt ? (
                <>
                  <i />
                  <CalendarDays />
                  {dateLabel(entry.completedAt, p.timeFormat)}
                </>
              ) : entry.location ? (
                <>
                  <i />
                  <MapPin />
                  {entry.location}
                </>
              ) : entry.targetDate ? (
                <>
                  <i />
                  <CalendarDays />
                  {dateLabel(entry.targetDate, p.timeFormat)}
                </>
              ) : (
                <>
                  <i />
                  <Flag />
                  {entry.priority}
                </>
              )}
            </span>
          )}
        </span>
      </button>
      {reviewing ? (
        entry.starred && (
          <span className="star filled" aria-label="Starred">
            <Star />
          </span>
        )
      ) : (
        <button
          className={'star ' + (entry.starred ? 'filled' : '')}
          aria-label={(entry.starred ? 'Unstar ' : 'Star ') + entry.title}
          aria-pressed={entry.starred}
          onClick={async () => {
            if (
              p.feedback.confirmStar &&
              !(await confirmAction(
                entry.starred ? 'Remove from Starred?' : 'Add to Starred?',
                entry.title,
                entry.starred ? 'Remove star' : 'Star item',
              ))
            )
              return
            if (await changeItem(entry, { starred: !entry.starred }))
              notify(entry.starred ? 'Removed from Starred' : 'Added to Starred', 'info')
          }}
        >
          <Star />
        </button>
      )}
    </motion.article>
  )
}
const filters = { status: '', priority: '', category: '', tag: '', sort: 'Newest first' }
export function Collection({ page, category }: { page: string; category?: string }) {
  const { categories, summary, title, p } = useSpace()
  const scope = new URLSearchParams(useLocation().search).get('scope')
  const [pending, setPending] = useState(scope === 'pending')
  const [filter, apply] = useState({
      ...filters,
      status: scope === 'active' ? 'In progress' : '',
      sort: page === 'items' ? (p.sort as string) : filters.sort,
    }),
    [draft, set] = useState<typeof filters | null>(null),
    [list, layout] = useState(p.layout === 'List')
  const term = useUI((s) => s.search),
    find = useUI((s) => s.find),
    done = page === 'completed'
  const qs = new URLSearchParams({
    ...filter,
    category: category || filter.category,
    status: done ? 'Completed' : filter.status,
    pending: pending && !filter.status ? 'true' : '',
    sort: done && filter.sort === sorts[0] ? 'Recently completed' : filter.sort,
    starred: page === 'starred' ? 'true' : '',
    q: term,
  }).toString()
  const data = useInfiniteQuery({
    queryKey: ['collection', qs],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api<Page<Item>>('items?' + qs + '&page=' + pageParam, 'GET', undefined, signal),
    getNextPageParam: (last, all) => (last.more ? all.length + 1 : undefined),
  })
  const counts = { ...data.data?.pages[0].counts },
    items = data.data?.pages.flatMap((page) => page.items) || []
  const [saving, order] = useState<string[] | null>(null)
  const manual =
    !reviewing &&
    filter.sort === 'Custom order' &&
    !term &&
    !pending &&
    !category &&
    !filter.category &&
    page === 'items' &&
    !filter.status &&
    !filter.priority &&
    !filter.tag
  const rearrange = async (ids: string[]) => {
    if (saving) return
    if (
      p.feedback.confirmOrder &&
      !(await confirmAction('Save this order?', 'Use the new arrangement for your list.', 'Save order'))
    )
      return
    order(ids)
    try {
      await send('items/order', { ids }, 'PUT')
      notify('Item order saved', 'info')
      await bust()
    } catch (e) {
      notify(message(e), 'error')
      await data.refetch()
    } finally {
      order(null)
    }
  }
  const byId = new Map(items.map((item) => [item.id, item]))
  const cardStyle = 'entries ' + (list ? 'list' : 'grid cards-' + p.cards)
  const more = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const button = more.current
    if (!button) return
    const observer = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !data.isFetching) void data.fetchNextPage()
      },
      { rootMargin: '360px' },
    )
    observer.observe(button)
    return () => observer.disconnect()
  }, [data.hasNextPage, data.isFetching, items.length])

  const num = Object.entries(filter).filter(
    ([k, v]) => k !== 'status' && v !== filters[k as keyof typeof filters],
  ).length
  const tabs = unique(['All items', 'Planned', 'In progress', 'Completed', ...p.statuses, filter.status])
  return (
    <>
      <div className="line heading">
        <h1>{category ? categories.find((c) => c.id === category)?.name || 'Category' : title(page)}</h1>
        <Add category={category} />
      </div>
      {pending && (
        <button className="chip mt-4" onClick={() => setPending(false)}>
          Pending items · Clear
        </button>
      )}
      <div className="filters">
        {done ? (
          <p className="desc mb-5">{data.data?.pages[0].total || 0} memories</p>
        ) : (
          <div className="tabs" aria-label="Filter by status">
            {tabs.map((n) => {
              const value = n === 'All items' ? '' : n,
                on = filter.status === value
              return (
                <button
                  key={n}
                  className={on ? 'selected' : ''}
                  onClick={() => {
                    setPending(false)
                    apply({ ...filter, status: value })
                  }}
                  aria-pressed={on}
                >
                  {n}
                  <small>{counts[value] || 0}</small>
                  {on && <motion.i layoutId="tab" transition={{ duration: 0.23 }} />}
                </button>
              )
            })}
          </div>
        )}
        <div className="actions">
          <button className="filter" onClick={() => set(filter)}>
            <SlidersHorizontal />
            Filters {num > 0 && '(' + num + ')'}
          </button>
          <div className="segment">
            {[LayoutGrid, List].map((Icon, i) => (
              <button
                key={i}
                aria-label={i ? 'List view' : 'Grid view'}
                aria-pressed={list === !!i}
                className={list === !!i ? 'selected' : ''}
                onClick={() => layout(!!i)}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
      </div>
      {data.isPending ? (
        <Loading />
      ) : data.isError ? (
        <Retry retry={data.refetch} />
      ) : items.length ? (
        <>
          {manual && items.length > 1 ? (
            <>
              <p className="desc mb-4">
                Drag the handles to arrange your list.{' '}
                {p.feedback.confirmOrder
                  ? 'You’ll be asked before changes are saved.'
                  : 'Your order saves automatically.'}
              </p>
              <Sortable
                className={'arrange ' + cardStyle}
                ids={saving || items.map((item) => item.id)}
                change={rearrange}
              >
                {(id) => (byId.has(id) ? <Card entry={byId.get(id)!} index={0} /> : null)}
              </Sortable>
            </>
          ) : (
            <section className={cardStyle}>
              {items.map((item, i) => (
                <Card key={item.id} entry={item} index={i} />
              ))}
            </section>
          )}
          {data.hasNextPage && (
            <button ref={more} className="filter mt-6" onClick={() => data.fetchNextPage()}>
              Load more
            </button>
          )}
        </>
      ) : (
        <div className="empty">
          <Layers3 />
          <h2>
            {term || num || pending || filter.status
              ? 'No matches'
              : reviewing
                ? 'No items here yet'
                : done
                  ? 'Your completed items will appear here'
                  : page === 'starred'
                    ? 'Star an item to keep it here'
                    : 'What would you like to do?'}
          </h2>
          {term || num || pending || filter.status ? (
            <button
              className="filter"
              onClick={() => {
                find('')
                setPending(false)
                apply(filters)
              }}
            >
              Clear filters
            </button>
          ) : (
            !reviewing && <span className="desc">Use the add button above to start a new entry.</span>
          )}
        </div>
      )}
      {draft && (
        <Modal title="Filter and sort" close={() => set(null)}>
          <Select
            label="Sort by"
            value={draft.sort}
            options={[...sorts]}
            onChange={(sort) => set({ ...draft, sort })}
          />
          {!category && (
            <Select
              label="Category"
              options={[{ id: '', name: 'All categories' }, ...categories]}
              value={draft.category}
              onChange={(category) => set({ ...draft, category })}
            />
          )}
          {(['status', 'priority', 'tag'] as const).map((k) =>
            done && k === 'status' ? null : (
              <Select
                key={k}
                label={k[0].toUpperCase() + k.slice(1)}
                value={draft[k]}
                options={[
                  { id: '', name: 'Any' },
                  ...unique(
                    k === 'status'
                      ? [...statuses, ...p.statuses, ...summary.statuses]
                      : k === 'priority'
                        ? [...priorities, ...p.priorities, ...summary.priorities]
                        : summary.tags,
                  ),
                ]}
                onChange={(v) => set({ ...draft, [k]: v })}
              />
            ),
          )}
          <div className="line">
            <button
              onClick={() => {
                setPending(false)
                apply(filters)
                set(null)
              }}
            >
              Reset
            </button>
            <button
              className="primary"
              onClick={() => {
                if (draft.status) setPending(false)
                apply(draft)
                set(null)
              }}
            >
              Apply filters
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export function Gallery() {
  const { title } = useSpace(),
    files = useAssets(),
    term = useUI((s) => s.search)
  const [mode, filter] = useState('All files'),
    [selected, view] = useState<Asset | null>(null),
    [error, fail] = useState('')
  const [replacement, setFile] = useState<File | null>(null),
    [busy, wait] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  async function replace() {
    if (!selected || !replacement || busy) return
    wait(true)
    fail('')
    try {
      const form = new FormData()
      form.append('file', await prepareFile(replacement))
      const next = await send<Asset>('media/' + selected.id, form, 'PUT')
      refreshAsset(next.id)
      view(next)
      setFile(null)
      await Promise.all([bust(), cache.invalidateQueries({ queryKey: ['me'] })])
      notify('File replaced')
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  const rows = (files.data || []).filter(
    (a) =>
      (mode === 'All files' || mode === a.kind) && a.name.toLowerCase().includes(term.toLowerCase()),
  )
  async function remove() {
    try {
      if (
        !selected ||
        busy ||
        !(await confirmAction(
          'Delete this file?',
          '“' + selected.name + '” will be permanently removed from your library.',
          'Permanently delete',
          true,
        ))
      )
        return
      wait(true)
      await api('media/' + selected.id, 'DELETE')
      view(null)
      await bust()
      notify('File deleted')
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <div className="line heading">
        <h1>{title('gallery')}</h1>
        {!reviewing && (
          <Library
            label={mode === 'audio' ? 'Add sounds' : mode === 'font' ? 'Add fonts' : 'Add files'}
            kind={
              mode === 'audio' || mode === 'font' || mode === 'image' || mode === 'video'
                ? mode
                : 'media'
            }
            multiple
            choose={() => notify('Added to gallery')}
          />
        )}
      </div>
      <div className="filters">
        <div className="tabs">
          {['All files', 'image', 'video', 'font', 'audio'].map((t) => (
            <button className={mode === t ? 'selected' : ''} key={t} onClick={() => filter(t)}>
              {t === 'audio' ? 'Sounds' : t === 'All files' ? t : t[0].toUpperCase() + t.slice(1) + 's'}
              {mode === t && <motion.i layoutId="media-tab" />}
            </button>
          ))}
        </div>
      </div>
      {files.isPending ? (
        <Loading />
      ) : files.isError ? (
        <Retry retry={files.refetch} />
      ) : !rows.length ? (
        <div className="empty">
          <Picture />
          No files to show
        </div>
      ) : (
        <div className="library-grid">
          {rows.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                view(a)
                fail('')

                setFile(null)
              }}
            >
              <AssetView asset={a} />
              <span>{a.name}</span>
            </button>
          ))}
        </div>
      )}
      {selected && (
        <Modal
          title={selected.name}
          close={() => {
            if (!busy) view(null)
          }}
          wide
        >
          <div className="viewer">
            <AssetView asset={selected} play />
          </div>
          <p className="desc">{(selected.size / 1024 / 1024).toFixed(2)} MB</p>
          {error && <InlineAlert>{error}</InlineAlert>}
          {!reviewing && (
            <input
              type="file"
              hidden
              ref={picker}
              accept={types[selected.kind]}
              onChange={(e) => {
                setFile(e.target.files?.[0] || null)

                fail('')
                e.target.value = ''
              }}
            />
          )}
          {replacement ? (
            <>
              <p>
                Replace this file with “{replacement.name}” everywhere it’s used? This can’t be undone.
              </p>
              <div className="tools wrap">
                <button className="filter" disabled={busy} onClick={() => setFile(null)}>
                  Cancel
                </button>
                <button className="primary" disabled={busy} onClick={replace}>
                  {busy ? 'Replacing…' : 'Replace everywhere'}
                </button>
              </div>
            </>
          ) : (
            <div className="tools wrap">
              <button
                className="filter"
                onClick={async () => {
                  try {
                    const blob = await privateFile(selected.id)
                    const link = document.createElement('a')
                    link.href = URL.createObjectURL(blob)
                    link.download = selected.name
                    link.click()
                    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
                  } catch (error) {
                    notify(message(error), 'error')
                  }
                }}
              >
                <ArrowDownToLine />
                Download
              </button>
              {!reviewing && (
                <>
                  <button className="filter" onClick={() => picker.current?.click()}>
                    <Upload />
                    Replace
                  </button>
                  <button className="danger" disabled={busy} onClick={remove}>
                    <Trash2 />
                    Delete
                  </button>
                </>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  )
}

export function MiniList({ items, empty = 'No items here yet.' }: { items: Item[]; empty?: string }) {
  const { p } = useSpace()
  return items.length ? (
    <div className="minilist">
      {items.map((item) => (
        <button key={item.id} onClick={() => show({ type: 'detail', item })}>
          <div className="mini">
            <Cover item={item} />
          </div>
          <span>
            {item.title}
            <small>
              {item.status} · {dateLabel(item.targetDate || item.updatedAt, p.timeFormat)}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
    </div>
  ) : (
    <p className="desc">{empty}</p>
  )
}
export function Dashboard() {
  const { summary: s, p, user, categories, go, title } = useSpace()
  const recent = useItems('recent'),
    upcoming = useItems('upcoming'),
    updated = useItems('recent?updated=true')
  const progress = percent(s.finished, s.total)
  const visible = sorted(widgets, p.widgets).filter((w) => !p.hidden.includes(w))
  return (
    <>
      <div className="line heading">
        <h1>
          {title('greeting', 'Welcome back')}, {user.name.split(' ')[0]}
        </h1>
        <Add />
      </div>
      <div className="dashboard">
        {!reviewing && !visible.length && (
          <button className="filter" onClick={() => go('customize#layout')}>
            Choose dashboard widgets
          </button>
        )}
        {visible.map((w) => {
          const result = w === 'Coming up' ? upcoming : w === 'Recently updated' ? updated : recent
          const count = w === 'High priority' ? s.high.length : result.data?.length
          // Keep short lists out of the same row as a full six-item list.
          const layout =
            w === 'Progress' || w === 'Categories'
              ? 'full'
              : !s.total
                ? 'compact-widget'
                : count === 0
                  ? 'full empty-widget'
                  : count !== 6
                    ? 'full'
                    : ''
          return (
            <div className={'panel ' + layout} key={w}>
              <h3>{title('widget' + widgets.indexOf(w), w)}</h3>
              {w === 'Progress' ? (
                <>
                  <div className="stats">
                    {[
                      ['All items', s.total, 'items'],
                      ['Completed', s.finished, 'completed'],
                      ['In progress', s.active, 'items?scope=active'],
                      ['Pending', s.pending, 'items?scope=pending'],
                    ].map(([label, n, page]) => (
                      <button key={label} onClick={() => go(String(page))}>
                        <strong>{n}</strong>
                        {label}
                      </button>
                    ))}
                  </div>
                  <Bar value={progress} />
                  <small>{progress}% complete</small>
                </>
              ) : w === 'Categories' ? (
                <div className="mini-cats">
                  {!reviewing && !categories.length && (
                    <button onClick={() => show({ type: 'category' })}>
                      <Plus />
                      Create category
                    </button>
                  )}
                  {categories.map((c) => (
                    <button key={c.id} onClick={() => go('category/' + c.id)}>
                      <SymbolIcon name={c.icon} color={c.color} />
                      <span>{c.name}</span>
                      <small>
                        {c.completed}/{c.total}
                      </small>
                    </button>
                  ))}
                </div>
              ) : w === 'High priority' ? (
                <MiniList items={s.high} empty="No high-priority items." />
              ) : result.isPending ? (
                <Loading />
              ) : result.isError ? (
                <Retry retry={result.refetch} />
              ) : (
                <MiniList
                  items={result.data}
                  empty={
                    w === 'Coming up'
                      ? 'No upcoming target dates.'
                      : w === 'Recently added'
                        ? 'No entries yet.'
                        : 'No recent changes.'
                  }
                />
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
export function Alerts() {
  const { p } = useSpace(),
    list = useItems('upcoming?days=' + p.days)
  return (
    <Modal title="Upcoming targets" close={() => show(null)}>
      <p className="desc">Next {p.days} days</p>
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <Retry retry={list.refetch} />
      ) : (
        <MiniList items={list.data} />
      )}
    </Modal>
  )
}
