import {
  Plane,
  Music2,
  Palette,
  Waves,
  Utensils,
  BedDouble,
  CircleDashed,
  Clock3,
  CircleCheck,
  CircleDot,
  PauseCircle,
} from 'lucide-react'
export const categories = [
  { name: 'Travel', icon: Plane },
  { name: 'Experiences', icon: Music2 },
  { name: 'Skills', icon: Palette },
  { name: 'Adventure', icon: Waves },
  { name: 'Food', icon: Utensils },
  { name: 'Stays', icon: BedDouble },
]
export const states = ['Not started', 'Planned', 'In progress', 'Completed', 'On hold'] as const
export const indicators = [CircleDashed, Clock3, CircleDot, CircleCheck, PauseCircle]
export type Entry = {
  id: number
  title: string
  category: string
  status: number
  place: string
  photo: number
  star: boolean
  note: string
}
export const examples: Entry[] = [
  {
    id: 1,
    title: 'See Mount Fuji at sunrise',
    category: 'Travel',
    status: 1,
    place: 'Japan',
    photo: 0,
    star: true,
    note: 'Take the early train and spend the night near Lake Kawaguchi.',
  },
  {
    id: 2,
    title: 'Take a pottery class',
    category: 'Skills',
    status: 2,
    place: 'Studio',
    photo: 1,
    star: false,
    note: 'Make a pair of bowls for Sunday breakfast.',
  },
  {
    id: 3,
    title: 'Go to a music festival',
    category: 'Experiences',
    status: 0,
    place: 'Barcelona',
    photo: 2,
    star: false,
    note: 'Find an open-air stage and stay for the last set.',
  },
  {
    id: 4,
    title: 'Learn to surf',
    category: 'Adventure',
    status: 2,
    place: 'Bali',
    photo: 7,
    star: false,
    note: 'Catch my first unbroken wave.',
  },
  {
    id: 5,
    title: 'Stay in a forest cabin',
    category: 'Stays',
    status: 1,
    place: 'Oregon',
    photo: 3,
    star: true,
    note: 'A long weekend with books, coffee and no schedule.',
  },
  {
    id: 6,
    title: 'Make pasta from scratch',
    category: 'Food',
    status: 3,
    place: 'Bologna',
    photo: 5,
    star: false,
    note: 'The trick was to roll it thin enough to see my hands through the dough.',
  },
  {
    id: 7,
    title: 'Chase the northern lights',
    category: 'Adventure',
    status: 1,
    place: 'Norway',
    photo: 6,
    star: true,
    note: 'Spend three nights away from the city lights.',
  },
  {
    id: 8,
    title: 'Walk through Kyoto in spring',
    category: 'Travel',
    status: 3,
    place: 'Japan',
    photo: 4,
    star: false,
    note: 'Cherry blossoms along the quiet streets at dawn.',
  },
]
export const sample = (category: string): Entry => ({
  id: 0,
  title: '',
  category,
  status: 0,
  place: '',
  photo: 0,
  star: false,
  note: '',
})
