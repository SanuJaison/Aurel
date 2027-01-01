import { useState, type CSSProperties } from 'react'
import { Check, ChevronDown, RotateCcw } from 'lucide-react'
import { Select } from '../components/ui'
import {
  designParts,
  designStyles,
  partKeys,
  type DesignPart,
  type DesignStyle,
  type Prefs,
} from '../shared'

type Design = Pick<Prefs, 'design' | 'parts'>
const finishes = {
  Classic: ['none', 'var(--border)', 'none', 'none'],
  Glass: [
    'var(--sheen)',
    'var(--edge)',
    'inset 0 1px var(--gleam), 0 6px 17px var(--shade)',
    'var(--frost)',
  ],
  Liquid: [
    'linear-gradient(150deg,#ffffff46, transparent 28%, #ffffff0a 64%,#ffffff30)',
    '#ffffff60',
    'inset 0 2px 2px #ffffff70, inset 0 -2px 4px #ffffff30, 0 6px 18px var(--shade)',
    'blur(var(--pane-blur)) saturate(175%)',
  ],
  Neumorphic: [
    'none',
    'transparent',
    '-4px -4px 10px var(--soft-light), 5px 5px 12px var(--soft-dark)',
    'none',
  ],
  Clay: [
    'linear-gradient(155deg,#ffffff20,transparent 70%)',
    'transparent',
    'inset 0 3px 5px #ffffff47, inset 0 -5px 9px #00000029, 0 5px 10px var(--shade)',
    'none',
  ],
  Flat: ['none', 'transparent', 'none', 'none'],
  Outline: ['none', 'color-mix(in srgb, var(--text) 48%, transparent)', 'none', 'none'],
  Brutalist: ['none', 'var(--text)', '3px 3px 0 var(--text)', 'none'],
} as const
function finish(style: DesignStyle, part: DesignPart) {
  const [shine, edge, shadow, filter] = finishes[style]
  const glass = style === 'Glass' || style === 'Liquid'
  const solid =
    part === 'inputs' ? 'var(--background)' : part === 'cards' ? 'var(--card)' : 'var(--surface)'
  const opacity = part === 'dialogs' ? 'max(83%, var(--pane-opacity))' : 'var(--pane-opacity)'
  const fill = glass
    ? 'color-mix(in srgb, ' + solid + ' ' + opacity + ', transparent)'
    : style === 'Outline' && part !== 'dialogs'
      ? 'var(--background)'
      : style === 'Flat'
        ? 'color-mix(in srgb,' + solid + ' 91%,var(--accent))'
        : solid
  return {
    fill,
    shine,
    edge,
    shadow,
    filter,
    width: style === 'Brutalist' ? '2px' : '1px',
    active: glass ? 'var(--selected)' : 'var(--active)',
    accent: glass ? 'color-mix(in srgb,var(--primary) 89%, transparent)' : 'var(--primary)',
    curve: style === 'Brutalist' ? '4px' : style === 'Clay' ? 'max(18px,var(--radius-lg))' : '',
  }
}
export function designVariables(p: Design) {
  const vars: Record<string, string> = {}
  for (const part of partKeys) {
    const style = p.parts?.[part] || p.design || 'Glass'
    if (part === 'background') {
      vars['canvas'] =
        style === 'Glass' || style === 'Liquid'
          ? 'var(--art)'
          : style === 'Clay'
            ? 'linear-gradient(145deg, var(--active),var(--background) 68%)'
            : 'none'
      vars['canvas-glow'] = style === 'Liquid' ? '1' : style === 'Glass' ? 'var(--tint)' : '0'
      vars['canvas-filter'] = style === 'Glass' || style === 'Liquid' ? 'invert(1) grayscale(1)' : 'none'
    } else {
      for (const [key, value] of Object.entries(finish(style, part)))
        if (value) vars[part + '-' + key] = value
    }
  }
  return vars
}
const follow = 'Use overall style'
export function DesignPicker({ p, edit }: { p: Design; edit: (change: Partial<Design>) => void }) {
  const [expanded, expand] = useState(false)
  const { design = 'Glass', parts = {} } = p
  const count = Object.keys(parts).length
  return (
    <div className="design-picker stack">
      <div className="theme-heading">
        <h3>Overall style</h3>
        <span className="desc">{design}</span>
      </div>
      <div className="design-options" role="group" aria-label="Overall style">
        {designStyles.map((style) => {
          const sample = finish(style, 'cards')
          return (
            <button
              type="button"
              key={style}
              aria-pressed={design === style}
              aria-label={style + ' style'}
              onClick={() => edit({ design: style })}
            >
              <span
                className="design-sample"
                style={
                  {
                    backgroundColor: sample.fill,
                    backgroundImage: sample.shine,
                    borderColor: sample.edge,
                    borderWidth: sample.width,
                    boxShadow: sample.shadow,
                    borderRadius: sample.curve || '11px',
                  } as CSSProperties
                }
              >
                <i />
                <b />
              </span>
              <span>{style}</span>
              {design === style && <Check aria-hidden />}
            </button>
          )
        })}
      </div>
      <button
        className="filter part-toggle"
        type="button"
        aria-label="Customize parts"
        aria-expanded={expanded}
        onClick={() => expand(!expanded)}
      >
        Customize parts {count ? ' · ' + count : ''}
        <ChevronDown />
      </button>
      {expanded && (
        <div className="stack">
          <p className="desc">
            Each part follows the overall style until you choose its own. Your overrides stay when you
            switch styles.
          </p>
          <div className="part-grid">
            {partKeys.map((part) => (
              <Select
                key={part}
                label={designParts[part] + ' style'}
                options={[follow, ...designStyles]}
                value={parts[part] || follow}
                onChange={(v) => {
                  const next = { ...parts }
                  if (v === follow) delete next[part]
                  else next[part] = v as DesignStyle
                  edit({ parts: next })
                }}
              />
            ))}
            <button
              type="button"
              className="filter"
              disabled={!count}
              onClick={() => edit({ parts: {} })}
            >
              <RotateCcw />
              Match all parts
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
