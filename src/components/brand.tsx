import { pathFor, type Prefs } from '../core'

export function WorkspaceBrand({ name, logo }: Pick<Prefs, 'name' | 'logo'>) {
  const title = name.trim() || 'Aurel'
  return (
    <span className="custom-logo" title={title}>
      {logo ? <img src={pathFor(logo)} alt="" /> : <i className="default-mark" aria-hidden="true" />}
      <span className="brand-name">{title}</span>
    </span>
  )
}
