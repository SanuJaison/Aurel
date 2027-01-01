import { Check } from 'lucide-react'
import { coverPhotos, defaultCover, defaults, pathFor, type Category } from '../core'

const names = [
  'Cinema',
  'TV night',
  'Neon city',
  'Alpine lake',
  'Retreat',
  'Writing',
  'Dinner',
  'Golden hour',
  'Live music',
  'Mountain trail',
  'Ocean',
  'Forest',
  'My Neighbor Totoro',
]

export function categoryCover(category?: Partial<Category>): string {
  if (category?.cover) return category.cover
  const index = defaults.findIndex(
    ([name, icon]) => name === category?.name || (category?.isDefault && category.icon === icon),
  )
  return defaultCover(index) ?? 'forest'
}

export function photoUrl(key: string) {
  if (key === 'anime') return import.meta.env.BASE_URL + 'covers/anime.jpg'
  if (key.startsWith('asset:')) return pathFor(key.slice(6))
  return coverPhotos.find((k) => k === key) ? import.meta.env.BASE_URL + 'covers/' + key + '.webp' : ''
}

export function Photos({
  value,
  pick,
}: {
  value?: string
  pick: (key: (typeof coverPhotos)[number], index: number) => void
}) {
  return (
    <div className="photo-options" role="group" aria-label="Cover photos">
      {coverPhotos.map((key, i) => (
        <button
          type="button"
          key={key}
          title={names[i]}
          aria-label={names[i] + ' cover'}
          aria-pressed={value === key}
          onClick={() => pick(key, i)}
        >
          <img src={photoUrl(key)} alt="" />
          {value === key && <Check />}
        </button>
      ))}
    </div>
  )
}
