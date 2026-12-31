import { StatusScreen, useNetwork } from './feedback'
import { useSpace } from '../core'
import {
  useState,
  useEffect,
  useRef,
  useId,
  useLayoutEffect,
  type ReactNode,
  type CSSProperties,
} from 'react'
import { createPortal } from 'react-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { useFloating, offset, flip, shift, autoUpdate, size } from '@floating-ui/react'
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  arrayMove,
  rectSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DayPicker } from 'react-day-picker'
import { HexColorPicker } from 'react-colorful'
import { X, Check, ChevronDown, GripVertical, CalendarDays, Plus, Search } from 'lucide-react'
import { classes, dateLabel, unique, today } from '../core'
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const el = useRef<HTMLDialogElement>(null),
    reduce = useReducedMotion()
  useLayoutEffect(() => {
    const d = el.current!,
      source = document.activeElement as HTMLElement,
      top = window.scrollY
    d.showModal()
    d.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
    // Keep the document's scrollbar and gutter in place, locking only the page behind the sheet.
    const blockOutside = (event: Event) => {
      const target = event.target
      if (
        event.cancelable &&
        (!(target instanceof Element) || !target.closest('dialog[open] .sheet,dialog[open] .popup'))
      )
        event.preventDefault()
    }
    const lock = () => {
      if (window.scrollY !== top) window.scrollTo({ top, behavior: 'instant' })
    }
    window.addEventListener('scroll', lock, { passive: true })
    document.addEventListener('wheel', blockOutside, { passive: false, capture: true })
    document.addEventListener('touchmove', blockOutside, { passive: false, capture: true })
    return () => {
      window.removeEventListener('scroll', lock)
      document.removeEventListener('wheel', blockOutside, true)
      document.removeEventListener('touchmove', blockOutside, true)
      d.close()
      source?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      className={wide ? 'wide' : ''}
      ref={el}
      aria-label={title}
      onClick={(e) => {
        if (e.target === el.current) close()
      }}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <motion.div
        className="sheet"
        initial={reduce ? false : { opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
      >
        <div className="line modal-heading">
          <h2>{title}</h2>
          <button type="button" className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}
export function Pop({
  label,
  trigger,
  children,
  style,
  wide = false,
  onOpen,
}: {
  onOpen?: () => void
  label: string
  trigger: ReactNode
  children: (close: () => void) => ReactNode
  style?: CSSProperties
  wide?: boolean
}) {
  const [open, toggle] = useState(false),
    id = useId()
  const { refs, floatingStyles } = useFloating({
    open,
    strategy: 'fixed',
    placement: 'bottom-start',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      flip({ padding: 10 }),
      shift({ padding: 10 }),
      size({
        padding: 10,
        apply: ({ availableHeight, rects, elements }) => {
          Object.assign(elements.floating.style, {
            maxHeight: Math.max(124, availableHeight) + 'px',
            minWidth: Math.min(innerWidth - 34, Math.max(rects.reference.width, 190)) + 'px',
          })
        },
      }),
    ],
  })
  const close = () => {
    toggle(false)
    ;(refs.reference.current as HTMLElement)?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (!open) return
    function outside(e: Event) {
      if (
        !refs.floating.current?.contains(e.target as Node) &&
        !(refs.reference.current as HTMLElement)?.contains(e.target as Node)
      )
        toggle(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        close()
      }
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside, true)
    document.addEventListener('keydown', escape, true)
    const el = refs.floating.current
    const frame = requestAnimationFrame(() =>
      el?.querySelector<HTMLElement>('input, [aria-selected=true],button')?.focus({ preventScroll: true }),
    )
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside, true)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])
  return (
    <>
      <button
        type="button"
        ref={refs.setReference}
        className="select"
        aria-label={label}
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        onClick={() => {
          if (!open) onOpen?.()
          toggle(!open)
        }}
        style={style}
      >
        {trigger}
        <ChevronDown />
      </button>
      {open &&
        createPortal(
          <div
            id={id}
            ref={refs.setFloating}
            className={classes('popup', wide && 'popup-wide')}
            style={floatingStyles}
          >
            {children(close)}
          </div>,
          (refs.reference.current as HTMLElement)?.closest('dialog') || document.body,
        )}
    </>
  )
}
export type Option = string | { id: string; name: string; icon?: ReactNode }
export function Select({
  label,
  value,
  options,
  onChange,
  onAdd,
  placeholder = 'Choose',
  hideLabel = false,
}: {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
  onAdd?: (name: string) => void
  placeholder?: string
  hideLabel?: boolean
}) {
  const [term, search] = useState('')
  const choices = options.map((o) => (typeof o === 'string' ? { id: o, name: o, icon: undefined } : o)),
    current = choices.find((o) => o.id === value)
  const matching = choices.filter((o) => o.name.toLowerCase().includes(term.trim().toLowerCase()))
  const addable =
    onAdd && term.trim() && !choices.some((o) => o.name.toLowerCase() === term.trim().toLowerCase())
  return (
    <div className="field">
      {!hideLabel && label}
      <Pop
        label={label}
        onOpen={() => search('')}
        trigger={
          <span>
            {current?.icon}
            {current?.name || value || placeholder}
          </span>
        }
      >
        {(close) => {
          const pick = (id: string) => {
            onChange(id)
            search('')
            close()
          }
          const add = () => {
            onAdd?.(term.trim())
            search('')
            close()
          }
          return (
            <div
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
                  e.preventDefault()
                  if (addable) add()
                  else if (matching[0]) pick(matching[0].id)
                }
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  const els = [...e.currentTarget.querySelectorAll<HTMLElement>('input,button')],
                    i = els.indexOf(document.activeElement as HTMLElement)
                  els[(i + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length]?.focus()
                }
              }}
            >
              {(options.length > 6 || onAdd) && (
                <div className="combo">
                  <Search />
                  <input
                    maxLength={80}
                    aria-label={'Find ' + label}
                    placeholder={onAdd ? 'Find or create…' : 'Search…'}
                    value={term}
                    onChange={(e) => search(e.target.value)}
                  />
                </div>
              )}
              <div role="listbox" aria-label={label}>
                {matching.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    role="option"
                    aria-selected={value === o.id}
                    onClick={() => pick(o.id)}
                  >
                    {o.icon}
                    {o.name}
                    {value === o.id && <Check />}
                  </button>
                ))}
              </div>
              {addable ? (
                <button type="button" className="option" onClick={add}>
                  <Plus /> Create “{term.trim()}”
                </button>
              ) : (
                !matching.length && <p className="desc p-3">No matches</p>
              )}
            </div>
          )
        }}
      </Pop>
    </div>
  )
}
function DateEntry({
  value,
  label,
  select,
}: {
  value: string
  label: string
  select: (v: string) => void
}) {
  const [typed, set] = useState(value)
  const valid =
    /^\d{4}-\d\d-\d\d$/.test(typed) &&
    Number.isFinite(Date.parse(typed)) &&
    new Date(typed).toISOString().slice(0, 10) === typed
  return (
    <div className="line">
      <input
        type="text"
        placeholder="YYYY-MM-DD"
        aria-label={'Type ' + label}
        value={typed}
        maxLength={10}
        onChange={(e) => set(e.target.value)}
        aria-invalid={!!typed && !valid}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (valid) select(typed)
          }
        }}
      />
      {typed !== value ? (
        <button type="button" disabled={!valid} onClick={() => select(typed)}>
          Apply
        </button>
      ) : (
        <button type="button" onClick={() => select(today())}>
          Today
        </button>
      )}
      <button type="button" onClick={() => select('')}>
        Clear
      </button>
    </div>
  )
}
export function Day({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (v: string) => void
}) {
  const date = value ? new Date(value + 'T12:00:00') : undefined
  return (
    <div className="field">
      {label}
      <Pop
        wide
        label={label}
        trigger={
          <span>
            <CalendarDays />
            {dateLabel(value) || 'Set date'}
          </span>
        }
      >
        {(close) => (
          <div className="calendar">
            <DayPicker
              mode="single"
              selected={date}
              defaultMonth={date}
              onSelect={(d) => {
                change(
                  d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10) : '',
                )
                close()
              }}
            />
            <DateEntry
              value={value}
              label={label}
              select={(v) => {
                change(v)
                close()
              }}
            />
          </div>
        )}
      </Pop>
    </div>
  )
}
export function Color({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (v: string) => void
}) {
  const [hex, type] = useState(value)
  useEffect(() => type(value), [value])
  return (
    <div className="field">
      {label}
      <Pop
        label={label}
        onOpen={() => type(value)}
        trigger={
          <span>
            <i className="swatch" style={{ background: value }} />
            {value.toUpperCase()}
          </span>
        }
      >
        {() => (
          <div className="colorbox">
            <HexColorPicker color={value} onChange={change} />
            <input
              aria-label={'Hex ' + label}
              value={hex}
              maxLength={7}
              onBlur={() => type(value)}
              onChange={(e) => {
                type(e.target.value)
                if (/^#?[a-f0-9]{6}$/i.test(e.target.value)) change('#' + e.target.value.replace('#', ''))
              }}
            />
          </div>
        )}
      </Pop>
    </div>
  )
}
function Row({ id, children }: { id: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id })
  return (
    <div
      className="sortable"
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={'Reorder ' + id}
        className="grip"
      >
        <GripVertical />
      </button>
      {children}
    </div>
  )
}
export function Sortable({
  ids,
  change,
  children,
  className = '',
}: {
  ids: string[]
  change: (ids: string[]) => void
  children: (id: string) => ReactNode
  className?: string
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id)
          change(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
      }}
    >
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        <div className={'sorter ' + className}>
          {ids.map((id) => (
            <Row key={id} id={id}>
              {children(id)}
            </Row>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
export function Tags({
  values,
  change,
  placeholder = 'Add and press Enter',
}: {
  values: string[]
  change: (a: string[]) => void
  placeholder?: string
}) {
  const [word, set] = useState('')
  const add = () => {
    if (word.trim()) {
      change(unique([...values, ...word.split(',').map((s) => s.trim())]))
      set('')
    }
  }
  return (
    <div className="chips">
      {values.map((t) => (
        <button
          type="button"
          className="chip"
          key={t}
          onClick={() => change(values.filter((i) => i !== t))}
        >
          {t}
          <X />
        </button>
      ))}
      <input
        placeholder={placeholder}
        value={word}
        maxLength={80}
        onChange={(e) => set(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if (['Enter', ','].includes(e.key)) {
            e.preventDefault()
            add()
          }
        }}
      />
    </div>
  )
}
export function Loading() {
  const space = useSpace()
  return <StatusScreen p={space?.p} screen="loading" small />
}
export function Retry({ retry }: { retry: () => void }) {
  const space = useSpace(),
    online = useNetwork()
  return <StatusScreen p={space?.p} screen={online ? 'server' : 'offline'} action={retry} small />
}
export function Bar({ value }: { value: number }) {
  return (
    <div className="track" role="progressbar" aria-valuenow={value}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: value + '%' }}
        transition={{ type: 'spring', stiffness: 100, damping: 22 }}
      />
    </div>
  )
}
