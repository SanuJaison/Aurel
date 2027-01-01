import { InlineAlert } from '../components/feedback'
import { confirmAction } from '../signals'
import { useState } from 'react'
import { FolderPlus, Pencil, Plus, Trash2, Check } from 'lucide-react'
import {
  type Category,
  cache,
  useUI,
  useSpace,
  notify,
  show,
  send,
  api,
  bust,
  message,
  categorySchema,
  percent,
} from '../core'
import { Bar, Color, Modal, Select, Sortable } from '../components/ui'
import { Photos, categoryCover, photoUrl } from './covers'
import { Icons, SymbolIcon, Library } from '../components/library'

export function CategoryForm({
  category,
  close,
  created,
}: {
  category?: Category
  close: () => void
  created?: (c: Category) => void
}) {
  const { categories, go } = useSpace()
  const original = {
    ...(category || { name: '', description: '', icon: 'Folder', color: '#b4b4b4' }),
    cover: categoryCover(category) as Category['cover'],
  }
  const [draft, set] = useState(original)
  const coverUrl = photoUrl(draft.cover || '')
  const [remove, ask] = useState(false),
    [to, move] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const save = async () => {
    wait(true)
    try {
      if (remove && category) {
        await api('categories/' + category.id, 'DELETE', { replacement: to })
        const state = useUI.getState()
        if (state.draft)
          state.preview({
            ...state.draft,
            categories: state.draft.categories.filter((id) => id !== category.id),
          })
        await cache.invalidateQueries({ queryKey: ['me'] })
        if (location.pathname.endsWith(category.id)) go('categories')
      } else {
        const result = categorySchema.safeParse(draft)
        if (!result.success) throw Error('Give your category a name.')
        const data = await send<Category>(
          'categories' + (category ? '/' + category.id : ''),
          result.data,
          category ? 'PUT' : 'POST',
        )
        await bust()
        created?.(data)
      }
      if (remove) await bust()
      close()
      notify(remove ? 'Category removed' : 'Category saved')
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  return (
    <Modal
      title={remove ? 'Delete category' : category ? 'Edit category' : 'New category'}
      close={async () => {
        if (busy) return
        if (
          JSON.stringify(original) !== JSON.stringify(draft) &&
          !(await confirmAction(
            'Discard category changes?',
            'Your edits to this category will be lost.',
            'Discard changes',
            true,
          ))
        )
          return
        close()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        {remove ? (
          <>
            <p>Remove “{draft.name}”?</p>
            {!!category?.total && (
              <Select
                label="Move items to"
                value={to}
                options={categories.filter((c) => c.id !== category.id)}
                onChange={move}
              />
            )}
          </>
        ) : (
          <>
            <div className="tools">
              <Icons value={draft.icon} set={(icon) => set({ ...draft, icon })} />
              <input
                data-focus
                required
                aria-label="Category name"
                maxLength={80}
                value={draft.name}
                onChange={(e) => set({ ...draft, name: e.target.value })}
                placeholder="Category name"
              />
            </div>
            <label>
              Description
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => set({ ...draft, description: e.target.value })}
              />
            </label>
            <div className="field">
              Category cover
              <Photos value={draft.cover} pick={(cover) => set({ ...draft, cover })} />
              <div className="tools wrap">
                {draft.cover?.startsWith('asset:') && (
                  <img alt="Selected cover" className="mini" src={coverUrl} />
                )}
                <Library
                  label="Choose cover"
                  choose={([file]) => set({ ...draft, cover: 'asset:' + file.id })}
                />
                <button
                  type="button"
                  aria-pressed={draft.cover === 'none'}
                  onClick={() => set({ ...draft, cover: 'none' })}
                >
                  No cover
                </button>
              </div>
            </div>
            <Color label="Icon color" value={draft.color} change={(color) => set({ ...draft, color })} />
          </>
        )}
        {error && <InlineAlert>{error}</InlineAlert>}
        <div className="line">
          {category && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => {
                ask(!remove)
                fail('')
              }}
            >
              {remove ? (
                'Cancel'
              ) : (
                <>
                  <Trash2 />
                  Delete
                </>
              )}
            </button>
          )}
          <button disabled={busy || !!(remove && category?.total && !to)} className="primary">
            {remove ? 'Confirm removal' : 'Save category'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
import { reviewing } from '../core'
export function Categories() {
  const { categories, go, p, save, title } = useSpace()
  return (
    <>
      <div className="line heading">
        <h1>{title('categories')}</h1>
        {!reviewing && (
          <button className="primary" onClick={() => show({ type: 'category' })}>
            <Plus />
            Category
          </button>
        )}
      </div>
      {!reviewing && (
        <p className="desc category-instructions">
          Drag the handles to change the order here and in your sidebar.
        </p>
      )}
      <Sortable
        className="catgrid"
        ids={categories.map((c) => c.id)}
        change={async (ids) => {
          if (
            p.feedback.confirmOrder &&
            !(await confirmAction(
              'Reorder categories?',
              'Change the order in Categories and your sidebar.',
              'Save order',
            ))
          )
            return
          try {
            await save({ categories: ids })
            notify('Category order saved', 'info')
          } catch (e) {
            notify(message(e), 'error')
          }
        }}
      >
        {(id) => {
          const c = categories.find((x) => x.id === id)!
          const photo = photoUrl(categoryCover(c))
          return (
            <>
              {!reviewing && (
                <button
                  className="icon edit"
                  aria-label={'Edit ' + c.name}
                  onClick={() => show({ type: 'category', category: c })}
                >
                  <Pencil />
                </button>
              )}
              <button className="catbody" onClick={() => go('category/' + id)}>
                <span className="category-photo">
                  {photo && <img loading="lazy" alt="" src={photo} />}
                  <span>
                    <SymbolIcon name={c.icon} color={c.color} />
                  </span>
                </span>
                <h3>{c.name}</h3>
                {c.description && <span className="desc">{c.description}</span>}
                <span className="line">
                  <span>{c.total} items</span>
                  <span>{c.completed} completed</span>
                </span>
                <Bar value={percent(c.completed, c.total)} />
              </button>
            </>
          )
        }}
      </Sortable>
      {!categories.length && (
        <div className="empty">
          <FolderPlus />
          {reviewing ? 'No categories' : 'Create your first category to get started.'}
        </div>
      )}
    </>
  )
}
