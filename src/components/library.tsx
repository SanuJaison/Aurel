import { InlineAlert } from './feedback'
import { useEffect, useRef, useState } from 'react'
import {
  Upload,
  Images,
  Plus,
  X,
  Activity,
  AlarmClock,
  Aperture,
  Archive,
  Armchair,
  Atom,
  Award,
  Backpack,
  BedDouble,
  Bike,
  Bookmark,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Bus,
  Camera,
  Car,
  Castle,
  Cat,
  ChefHat,
  Cherry,
  Clapperboard,
  Cloud,
  Coffee,
  Compass,
  Crown,
  Diamond,
  Dog,
  Dumbbell,
  Earth,
  Film,
  Flame,
  Flower2,
  Folder,
  Gamepad2,
  Gem,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Hospital,
  IceCreamBowl,
  Landmark,
  Layers3,
  BookMarked,
  ListChecks,
  MapPin,
  Medal,
  Mic,
  Mountain,
  Music2,
  Palette,
  PartyPopper,
  PawPrint,
  Pencil,
  Plane,
  PlusCircle,
  Rocket,
  Ship,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Target,
  Tent,
  TrainFront,
  TreePine,
  Trophy,
  Tv,
  Utensils,
  Video,
  Waves,
  Wine,
  Wrench,
  LayoutDashboard,
  Shapes,
  CircleCheck,
  SlidersHorizontal,
  Settings,
  Check,
} from 'lucide-react'
import { pathFor, useAssets, upload, message, notify, type Asset } from '../core'
import { Modal, Loading, Retry } from './ui'
export const symbols = {
  Activity,
  AlarmClock,
  Aperture,
  Archive,
  Armchair,
  Atom,
  Award,
  Backpack,
  BedDouble,
  Bike,
  Bookmark,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Bus,
  Camera,
  Car,
  Castle,
  Cat,
  ChefHat,
  Cherry,
  Clapperboard,
  Cloud,
  Coffee,
  Compass,
  Crown,
  Diamond,
  Dog,
  Dumbbell,
  Earth,
  Film,
  Flame,
  Flower2,
  Folder,
  Gamepad2,
  Gem,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Hospital,
  IceCreamBowl,
  Landmark,
  Layers3,
  BookMarked,
  ListChecks,
  MapPin,
  Medal,
  Mic,
  Mountain,
  Music2,
  Palette,
  PartyPopper,
  PawPrint,
  Pencil,
  Plane,
  PlusCircle,
  Rocket,
  Ship,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Target,
  Tent,
  TrainFront,
  TreePine,
  Trophy,
  Tv,
  Utensils,
  Video,
  Waves,
  Wine,
  Wrench,
  LayoutDashboard,
  Shapes,
  CircleCheck,
  SlidersHorizontal,
  Settings,
  Images,
  Check,
}
export const navIcons: Record<string, string> = {
  items: 'Layers3',
  dashboard: 'LayoutDashboard',
  categories: 'Shapes',
  starred: 'Star',
  completed: 'CircleCheck',
  gallery: 'Images',
  customize: 'SlidersHorizontal',
  settings: 'Settings',
}
export function SymbolIcon({ name, color }: { name?: string; color?: string }) {
  if (name?.startsWith('asset:')) return <img className="symbol" alt="" src={pathFor(name.slice(6))} />
  if (name?.startsWith('text:'))
    return (
      <span className="symbol" style={{ color }}>
        {name.slice(5)}
      </span>
    )
  const Icon = Object.hasOwn(symbols, name || '') ? symbols[name as keyof typeof symbols] : Folder
  return <Icon style={{ color }} />
}
type Kind = keyof typeof types
export const types = {
  audio: 'audio/mpeg,audio/wav,.wav,.mp3',
  video: 'video/mp4,video/webm,video/quicktime',
  font: '.woff2,.woff,.ttf,.otf',
  media:
    'image/svg+xml,image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime',
  image: 'image/svg+xml,image/png,image/jpeg,image/webp,image/gif,image/avif',
}
function VideoTile({ src, play }: { src: string; play: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [near, load] = useState(false)
  useEffect(() => {
    const video = ref.current
    if (play || near || !video) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          load(true)
          observer.disconnect()
        }
      },
      { rootMargin: '180px' },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [play, near])
  return (
    <video
      ref={ref}
      controls={play}
      playsInline
      preload="metadata"
      src={play || near ? src + '#t=0.1' : undefined}
    />
  )
}

export function AssetView({ asset, play = false }: { asset: Asset; play?: boolean }) {
  if (asset.kind === 'audio')
    return play ? (
      <audio aria-label={asset.name} controls preload="metadata" src={pathFor(asset.id)} />
    ) : (
      <Music2 />
    )
  if (asset.kind === 'video') return <VideoTile play={play} src={pathFor(asset.id)} />
  if (asset.kind === 'font') return <small>{asset.name}</small>
  return <img decoding="async" loading="lazy" src={pathFor(asset.id)} alt={asset.name} />
}
export function Library({
  kind = 'image',
  choose,
  multiple = false,
  label = 'Choose file',
}: {
  kind?: Kind
  choose: (a: Asset[]) => void
  multiple?: boolean
  label?: string
}) {
  const [open, set] = useState(false)
  return (
    <>
      <button className="filter" type="button" onClick={() => set(true)}>
        <Images />
        {label}
      </button>
      {open && (
        <Picker
          kind={kind}
          multiple={multiple}
          close={() => set(false)}
          choose={(assets) => {
            choose(assets)
            set(false)
          }}
        />
      )}
    </>
  )
}
function Picker({
  kind,
  multiple,
  close,
  choose,
}: {
  kind: Kind
  multiple: boolean
  close: () => void
  choose: (files: Asset[]) => void
}) {
  const assets = useAssets(),
    input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [selection, select] = useState<Asset[]>([]),
    [q, find] = useState('')
  const files = (assets.data || []).filter(
    (a) =>
      (a.kind === kind || (kind === 'media' && ['image', 'video'].includes(a.kind))) &&
      a.name.toLowerCase().includes(q.toLowerCase()),
  )
  async function add(list: File[]) {
    if (!list.length || busy) return
    fail('')
    setBusy(true)
    try {
      if (list.length > 15 || list.some((f) => f.size > 100 * 1024 * 1024 || !f.size))
        throw Error('Select up to 15 files at a time, each between 1 byte and 100 MB.')
      if (kind === 'video' && list.some((f) => !f.type.startsWith('video/')))
        throw Error('Choose a video file.')
      const result = await upload(multiple ? list : list.slice(0, 1), kind === 'video' ? 'media' : kind)
      choose([...selection, ...result])
    } catch (e) {
      fail(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={kind === 'audio' ? 'Sound library' : kind === 'font' ? 'Font library' : 'Media library'}
      close={close}
      wide
    >
      <input
        type="file"
        hidden
        ref={input}
        multiple={multiple}
        accept={types[kind]}
        onChange={(e) => {
          add(Array.from(e.target.files || []))
          e.target.value = ''
        }}
      />
      <button
        type="button"
        className="drop"
        disabled={busy}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          add(Array.from(e.dataTransfer.files))
        }}
        onClick={() => input.current?.click()}
      >
        <Upload />
        {busy ? 'Uploading…' : 'Drop files or browse'}
        <span>
          {kind === 'audio'
            ? 'WAV or MP3 · up to 2 MB'
            : kind === 'font'
              ? 'WOFF2, WOFF, TTF, OTF'
              : kind === 'image'
                ? 'PNG, JPEG, WebP, GIF, AVIF or SVG (saved as PNG)'
                : 'Images and MP4, MOV or WebM'}
        </span>
      </button>
      {error && <InlineAlert>{error}</InlineAlert>}
      <input placeholder="Find a file…" value={q} onChange={(e) => find(e.target.value)} />
      {assets.isPending ? (
        <Loading />
      ) : assets.isError ? (
        <Retry retry={assets.refetch} />
      ) : (
        <div className="thumbnails">
          {files.map((a) => {
            const on = selection.some((s) => s.id === a.id)
            return (
              <button
                type="button"
                key={a.id}
                aria-label={a.name}
                className={on ? 'picked' : ''}
                disabled={busy}
                onClick={() =>
                  multiple
                    ? select(on ? selection.filter((s) => s.id !== a.id) : [...selection, a])
                    : choose([a])
                }
              >
                <AssetView asset={a} />
                {on && <Check />}
              </button>
            )
          })}
        </div>
      )}
      {multiple && (
        <button
          type="button"
          className="primary"
          disabled={!selection.length || busy}
          onClick={() => choose(selection)}
        >
          Use selected ({selection.length})
        </button>
      )}
    </Modal>
  )
}
export function Icons({
  value,
  set,
  label = 'Choose icon',
}: {
  value: string
  set: (v: string) => void
  label?: string
}) {
  const [open, toggle] = useState(false),
    [term, find] = useState(''),
    [emoji, type] = useState('')
  const pick = (v: string) => {
    set(v)
    toggle(false)
  }
  return (
    <>
      <button
        type="button"
        title={label}
        aria-label={label}
        className="icon tile"
        onClick={() => toggle(true)}
      >
        <SymbolIcon name={value} />
      </button>
      {open && (
        <Modal title="Choose icon" close={() => toggle(false)}>
          <input
            data-focus
            placeholder="Search icons"
            value={term}
            onChange={(e) => find(e.target.value)}
          />
          <div className="iconset">
            {Object.keys(symbols)
              .filter((n) => n.toLowerCase().includes(term.toLowerCase()))
              .map((n) => (
                <button
                  className={'icon ' + (n === value ? 'chosen' : '')}
                  title={n}
                  key={n}
                  type="button"
                  onClick={() => pick(n)}
                >
                  <SymbolIcon name={n} />
                </button>
              ))}
          </div>
          <div className="line">
            <input
              placeholder="Emoji or initials"
              value={emoji}
              maxLength={10}
              onChange={(e) => type(e.target.value)}
            />
            <button
              type="button"
              disabled={!emoji.trim()}
              className="filter"
              onClick={() => pick('text:' + emoji.trim())}
            >
              Use text
            </button>
          </div>
          <Library label="Choose your own image" choose={(a) => pick('asset:' + a[0].id)} />
        </Modal>
      )}
    </>
  )
}
export function Picture({ id, set, label }: { id: string; set: (id: string) => void; label: string }) {
  return (
    <div className="tools">
      {id && <img className="mini" src={pathFor(id)} alt="" />}
      <Library label={label} choose={(a) => set(a[0].id)} />
      {id && (
        <button className="icon" type="button" aria-label={'Remove ' + label} onClick={() => set('')}>
          <X />
        </button>
      )}
    </div>
  )
}
