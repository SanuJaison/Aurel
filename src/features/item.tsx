import { InlineAlert } from '../components/feedback'
import { confirmAction } from '../signals'
import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Plus,
  X,
  Check,
  Pencil,
  Trash2,
  Link2,
  CalendarDays,
  CircleCheck,
  RotateCcw,
  Star,
  ArrowUpRight,
  Image as ImageIcon,
  MapPin,
} from 'lucide-react'
import {
  useSpace,
  reviewing,
  show,
  send,
  useAssets,
  bust,
  notify,
  message,
  itemSchema,
  unique,
  blank,
  today,
  links,
  statuses,
  priorities,
  dateLabel,
  pathFor,
  type Item,
  type ItemDraft,
  type Category,
} from '../core'
import { Modal, Select, Day, Tags, Sortable } from '../components/ui'
import { Library, AssetView, SymbolIcon } from '../components/library'
import { Photos, categoryCover, photoUrl } from './covers'
import { coverPhotos } from '../core'
import { CategoryForm } from './categories'
export function Cover({
  item,
}: {
  item: Pick<ItemDraft, 'cover' | 'coverImage'> & { categoryId?: string }
}) {
  const space = useSpace()
  const cover =
    item.cover === -2
      ? categoryCover(space?.categories.find((c) => c.id === item.categoryId))
      : coverPhotos[item.cover - 8]
  const url = item.coverImage
    ? pathFor(item.coverImage)
    : item.cover >= 0 && item.cover < 8
      ? import.meta.env.BASE_URL + 'covers/preset-' + (item.cover + 1) + '.webp'
      : photoUrl(cover || '')
  return (
    <div className={'photo photo-' + item.cover}>
      {url ? (
        <img alt="" loading="lazy" decoding="async" src={url} />
      ) : (
        <div className="blank-cover">
          <ImageIcon />
        </div>
      )}
    </div>
  )
}
export async function changeItem(item: Item, patch: Partial<ItemDraft>) {
  try {
    const data = await send<Item>('items/' + item.id, patch, 'PATCH')
    await bust()
    return data
  } catch (e) {
    notify(message(e), 'error')
  }
}
export function ItemEditor({ item, category }: { item?: Item; category?: string }) {
  const { p, categories, summary, save, title } = useSpace(),
    assets = useAssets()
  const [draft, set] = useState<ItemDraft>(
    item ?? blank(category || categories[0]?.id || '', p.currency),
  )
  const [adding, add] = useState(false),
    [custom, setCustom] = useState({
      statuses: p.statuses,
      priorities: p.priorities,
      linkTypes: p.linkTypes,
    })
  const [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [dirty, edit] = useState(false)
  const patch = (v: Partial<ItemDraft>) => {
    set((d) => ({ ...d, ...v }))
    edit(true)
  }
  function choice(
    key: 'statuses' | 'priorities' | 'linkTypes',
    value: string,
    update: (s: string) => void,
  ) {
    setCustom({ ...custom, [key]: unique([...custom[key], value]) })
    update(value)
  }
  const status = (s: string) =>
    patch({ status: s, completedAt: s === 'Completed' ? draft.completedAt || today() : '' })
  const reference = (i: number, v: Partial<ItemDraft['referenceLinks'][number]>) =>
    patch({ referenceLinks: draft.referenceLinks.map((l, n) => (n === i ? { ...l, ...v } : l)) })
  async function submit(remove = false) {
    if (busy) return
    wait(true)
    fail('')
    try {
      if (remove && item) await send('items/' + item.id, undefined, 'DELETE')
      else {
        const valid = itemSchema.safeParse(draft)
        if (!valid.success)
          throw Error(
            valid.error.issues
              .map((e) =>
                e.path[0] === 'categoryId' ? 'Choose a category' : e.path.join(' ') + ' · ' + e.message,
              )
              .join(' / '),
          )
        const changes = Object.fromEntries(
          Object.entries(custom).filter(([k, v]) => v !== p[k as keyof typeof custom]),
        )
        if (Object.keys(changes).length) await save(changes)
        await send('items' + (item ? '/' + item.id : ''), valid.data, item ? 'PUT' : 'POST')
      }
      await bust()
      show(null)
      notify(remove ? 'Item removed' : item ? 'Changes saved' : 'Added to your list')
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  const close = () => {
    if (busy) return
    if (dirty) {
      void confirmAction(
        'Discard changes?',
        'Your unsaved changes will be lost.',
        'Discard changes',
        true,
      ).then((yes) => {
        if (yes) show(null)
      })
    } else show(null)
  }
  const attached = draft.media.map((id) => assets.data?.find((a) => a.id === id))
  return (
    <Modal wide title={item ? 'Edit item' : title('add', 'Add item')} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label>
          Title
          <input
            data-focus
            maxLength={180}
            required
            placeholder="What do you want to do?"
            value={draft.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </label>
        <div className="field">
          Category
          <div className="tools">
            <Select
              hideLabel
              label="Category"
              placeholder="Choose a category"
              value={draft.categoryId}
              options={categories.map((c) => ({
                ...c,
                icon: <SymbolIcon name={c.icon} color={c.color} />,
              }))}
              onChange={(categoryId) => patch({ categoryId })}
            />
            <button
              type="button"
              className="icon tile"
              aria-label="Create category"
              onClick={() => add(true)}
            >
              <Plus />
            </button>
          </div>
        </div>
        <div className="pair">
          <Select
            label="Status"
            options={unique([...statuses, ...custom.statuses, ...summary.statuses])}
            value={draft.status}
            onChange={status}
            onAdd={(s) => choice('statuses', s, status)}
          />
          <Select
            label="Priority"
            options={unique([...priorities, ...custom.priorities, ...summary.priorities])}
            value={draft.priority}
            onChange={(priority) => patch({ priority })}
            onAdd={(s) => choice('priorities', s, (priority) => patch({ priority }))}
          />
        </div>
        <label>
          Description
          <textarea
            rows={2}
            value={draft.description}
            onChange={(e) => patch({ description: e.target.value })}
          />
        </label>
        <div className="field">
          Cover image
          <button
            type="button"
            className="use-category-cover"
            aria-pressed={draft.cover === -2 && !draft.coverImage}
            onClick={() => patch({ cover: -2, coverImage: '' })}
          >
            <span>
              <Cover item={{ categoryId: draft.categoryId, cover: -2, coverImage: '' }} />
            </span>
            Use category cover
            {draft.cover === -2 && !draft.coverImage && <Check />}
          </button>
          <Photos
            value={!draft.coverImage ? coverPhotos[draft.cover - 8] : undefined}
            pick={(_, i) => patch({ cover: 8 + i, coverImage: '' })}
          />
          <div className="picks">
            {Array.from({ length: 8 }, (_, i) => (
              <button
                type="button"
                key={i}
                aria-label={'Cover ' + (i + 1)}
                aria-pressed={draft.cover === i && !draft.coverImage}
                onClick={() => patch({ cover: i, coverImage: '' })}
              >
                <Cover item={{ cover: i, coverImage: '' }} />
                {draft.cover === i && !draft.coverImage && <Check />}
              </button>
            ))}
          </div>
          <div className="tools wrap">
            {draft.coverImage && <img alt="" className="mini" src={pathFor(draft.coverImage)} />}
            <Library label="Choose cover" choose={(a) => patch({ coverImage: a[0].id })} />
            <button type="button" onClick={() => patch({ cover: -1, coverImage: '' })}>
              No cover
            </button>
          </div>
        </div>
        <div className="field">
          Tags
          <Tags values={draft.tags} change={(tags) => patch({ tags })} />
        </div>
        <div className="pair">
          <Day
            value={draft.targetDate}
            label="Target date"
            change={(targetDate) => patch({ targetDate })}
          />
          {draft.status === 'Completed' ? (
            <Day
              label="Completed on"
              value={draft.completedAt}
              change={(completedAt) => patch({ completedAt })}
            />
          ) : (
            <label>
              Location
              <input value={draft.location} onChange={(e) => patch({ location: e.target.value })} />
            </label>
          )}
        </div>
        {draft.status === 'Completed' && (
          <label>
            Location
            <input value={draft.location} onChange={(e) => patch({ location: e.target.value })} />
          </label>
        )}
        <div className="pair">
          <label>
            Estimated budget
            <input
              type="number"
              min="0"
              step="any"
              placeholder="0.00"
              value={draft.estimatedBudget ?? ''}
              onChange={(e) =>
                patch({ estimatedBudget: e.target.value === '' ? null : Number(e.target.value) })
              }
            />
          </label>
          <Select
            label="Currency"
            options={unique([...Intl.supportedValuesOf('currency'), draft.currency])}
            value={draft.currency}
            onChange={(currency) => patch({ currency })}
            onAdd={(currency) => patch({ currency })}
          />
        </div>
        <label>
          Personal notes
          <textarea rows={3} value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} />
        </label>
        <div className="line">
          <h3>Photos and videos</h3>
          <Library
            kind="media"
            multiple
            label="Add media"
            choose={(files) => patch({ media: unique([...draft.media, ...files.map((a) => a.id)]) })}
          />
        </div>
        {!!draft.media.length && (
          <Sortable ids={draft.media} change={(media) => patch({ media })}>
            {(id) => {
              const file = attached.find((a) => a?.id === id)
              return (
                <div className="tools wrap">
                  {file && (
                    <div className="mini">
                      <AssetView asset={file} />
                    </div>
                  )}
                  {file?.kind === 'image' && (
                    <button
                      type="button"
                      className="icon"
                      title="Use as cover"
                      onClick={() => patch({ coverImage: id })}
                    >
                      <ImageIcon />
                    </button>
                  )}
                  <Library
                    kind="media"
                    label="Replace"
                    choose={(a) =>
                      patch({
                        media: unique(draft.media.map((k) => (k === id ? a[0].id : k))),
                        ...(draft.coverImage === id
                          ? { coverImage: a[0].kind === 'image' ? a[0].id : '' }
                          : {}),
                      })
                    }
                  />
                  <button
                    type="button"
                    className="icon"
                    aria-label="Remove attachment"
                    onClick={() => patch({ media: draft.media.filter((i) => i !== id) })}
                  >
                    <X />
                  </button>
                </div>
              )
            }}
          </Sortable>
        )}
        <div className="line">
          <h3>Reference links</h3>
          <button
            className="filter"
            type="button"
            onClick={() =>
              patch({
                referenceLinks: [
                  ...draft.referenceLinks,
                  { url: '', description: '', title: '', type: 'Website' },
                ],
              })
            }
          >
            <Plus />
            Add link
          </button>
        </div>
        {draft.referenceLinks.map((l, i) => (
          <div className="panel" key={i}>
            <div className="tools">
              <input
                required
                type="url"
                placeholder="https://"
                aria-label="Web address"
                value={l.url}
                onChange={(e) => reference(i, { url: e.target.value })}
              />
              <button
                className="icon"
                type="button"
                aria-label="Remove link"
                onClick={() => patch({ referenceLinks: draft.referenceLinks.filter((_, n) => i !== n) })}
              >
                <X />
              </button>
            </div>
            <div className="pair">
              <label>
                Link title
                <input value={l.title} onChange={(e) => reference(i, { title: e.target.value })} />
              </label>
              <Select
                label="Link type"
                value={l.type}
                options={unique([...links, ...custom.linkTypes])}
                onChange={(type) => reference(i, { type })}
                onAdd={(s) => choice('linkTypes', s, (type) => reference(i, { type }))}
              />
            </div>
            <input
              placeholder="Description"
              value={l.description}
              onChange={(e) => reference(i, { description: e.target.value })}
            />
          </div>
        ))}
        <div className="line">
          <h3>Custom fields</h3>
          <button
            type="button"
            className="filter"
            onClick={() => patch({ fields: [...draft.fields, { name: '', value: '' }] })}
          >
            <Plus />
            Add field
          </button>
        </div>
        {draft.fields.map((field, i) => (
          <div className="tools" key={i}>
            {(['name', 'value'] as const).map((k) => (
              <input
                key={k}
                required={k === 'name'}
                placeholder={k === 'name' ? 'Field name' : 'Value'}
                value={field[k]}
                onChange={(e) =>
                  patch({
                    fields: draft.fields.map((f, n) =>
                      i === n ? { ...field, [k]: e.target.value } : f,
                    ),
                  })
                }
              />
            ))}
            <button
              className="icon"
              type="button"
              aria-label="Remove field"
              onClick={() => patch({ fields: draft.fields.filter((_, n) => n !== i) })}
            >
              <X />
            </button>
          </div>
        ))}
        <div className="commit">
          {error && <InlineAlert>{error}</InlineAlert>}
          <div className="line">
            {item ? (
              <button
                type="button"
                className="danger"
                disabled={busy}
                onClick={async () => {
                  if (
                    await confirmAction(
                      'Delete item?',
                      '“' + item.title + '” will be removed. Uploaded files stay in your library.',
                      'Delete item',
                      true,
                    )
                  )
                    await submit(true)
                }}
              >
                <Trash2 />
                Delete
              </button>
            ) : (
              <button type="button" onClick={close}>
                Cancel
              </button>
            )}
            <button disabled={busy} className="primary">
              {busy ? 'Saving…' : item ? 'Save changes' : title('add', 'Add item')}
            </button>
          </div>
        </div>
      </form>
      {adding && <CategoryForm close={() => add(false)} created={(c) => patch({ categoryId: c.id })} />}
    </Modal>
  )
}

export function Details({ item }: { item: Item }) {
  const { categories, p, summary } = useSpace(),
    assets = useAssets()
  const [entry, set] = useState(item),
    [busy, wait] = useState(false)
  const update = async (status: string) => {
    if (busy || status === entry.status) return
    if (
      p.feedback.confirmStatus &&
      !(await confirmAction(
        'Change status?',
        'Set “' + entry.title + '” to ' + status + '?',
        'Change status',
      ))
    )
      return
    wait(true)
    const saved = await changeItem(entry, { status })
    if (saved) {
      set(saved)
      notify(status === 'Completed' ? 'Item completed' : 'Status updated')
    }
    wait(false)
  }
  const facts = [
    ['Category', categories.find((c) => c.id === entry.categoryId)?.name],
    ['Priority', entry.priority],
    ['Location', entry.location],
    [
      'Budget',
      entry.estimatedBudget === null
        ? ''
        : entry.estimatedBudget.toLocaleString() + ' ' + entry.currency,
    ],
    ['Target date', dateLabel(entry.targetDate, p.timeFormat)],
    ['Completed', dateLabel(entry.completedAt, p.timeFormat)],
    ['Added', dateLabel(entry.createdAt, p.timeFormat)],
    ...entry.fields.map((f) => [f.name, f.value]),
  ]
  return (
    <Modal wide title="Item details" close={() => show(null)}>
      <div className="cover">
        <Cover item={entry} />
      </div>
      <h2>{entry.title}</h2>
      {entry.description && <p className="notes">{entry.description}</p>}
      {reviewing ? (
        <span className="chip">{entry.status}</span>
      ) : (
        <div className="tools wrap">
          <Select
            hideLabel
            label="Change status"
            options={unique([...statuses, ...p.statuses, ...summary.statuses])}
            value={entry.status}
            onChange={update}
          />
          <button
            disabled={busy}
            className="filter"
            onClick={() => update(entry.status === 'Completed' ? 'Not started' : 'Completed')}
          >
            {entry.status === 'Completed' ? (
              <>
                <RotateCcw />
                Reopen
              </>
            ) : (
              <>
                <CircleCheck />
                Mark completed
              </>
            )}
          </button>
        </div>
      )}
      <div className="pair">
        {facts.map(
          ([key, val], i) =>
            val && (
              <div key={i}>
                <p className="desc">{key}</p>
                {val}
              </div>
            ),
        )}
      </div>
      <div className="tools wrap">
        {entry.tags.map((t) => (
          <span className="chip" key={t}>
            {t}
          </span>
        ))}
      </div>
      {entry.notes && (
        <div className="panel">
          <h3>Personal notes</h3>
          <p className="notes">{entry.notes}</p>
        </div>
      )}
      {entry.referenceLinks.map((l, i) => (
        <a className="panel ref" key={i} href={l.url} target="_blank" rel="noopener noreferrer">
          <span>
            <Link2 />
            {l.title || l.url} · {l.type}
          </span>
          {l.description}
          <ArrowUpRight />
        </a>
      ))}
      {entry.media.map((id) => {
        const a = assets.data?.find((file) => file.id === id)
        return a ? (
          <div className="viewer" key={id}>
            <AssetView asset={a} play />
          </div>
        ) : null
      })}
      {!reviewing && (
        <div className="line commit">
          <span className="desc">Edit to add files and links</span>
          <button className="primary" onClick={() => show({ type: 'item', item: entry })}>
            <Pencil />
            Edit
          </button>
        </div>
      )}
    </Modal>
  )
}
