import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { confirmAction, message, notify, send, updateUser, useSpace, type User } from '../core'

export const visibilityNotice =
  'Authorized Aurel administrators can review your profile, list entries, notes, uploaded files and device information. When you unlock, Aurel shows your online status, an estimated network location and device details. You can disable the estimates and extra details below. Sharing coordinates is optional.'

export function PrivacyPanel() {
  const { user } = useSpace()
  const point = user.sharedLocation
  const [busy, setBusy] = useState(false)

  async function share(key: 'shareNetwork' | 'shareDevice') {
    if (busy) return
    const enabled = user[key] !== false
    const term = key === 'shareNetwork' ? 'network location' : 'extra device details'
    if (
      !(await confirmAction(
        enabled ? 'Stop sharing ' + term + '?' : 'Share ' + term + '?',
        enabled
          ? 'Previously shared ' + term + ' will be removed.'
          : 'Administrators will see this information when you unlock your space.',
        enabled ? 'Stop sharing' : 'Share',
      ))
    )
      return
    setBusy(true)
    try {
      updateUser(
        await send<User>(
          'account/sharing',
          {
            shareNetwork: user.shareNetwork !== false,
            shareDevice: user.shareDevice !== false,
            [key]: !enabled,
          },
          'PUT',
        ),
      )
      notify('Privacy settings updated')
    } catch (e) {
      notify(message(e), 'error')
    } finally {
      setBusy(false)
    }
  }
  async function change(remove: boolean) {
    if (busy) return
    if (
      !(await confirmAction(
        remove ? 'Remove shared location?' : 'Share your approximate location?',
        remove
          ? 'The shared coordinates will be removed from your profile.'
          : 'Aurel will send a one-time location rounded to 0.1° to your profile. Administrators can view it until you remove it.',
        remove ? 'Remove location' : 'Share once',
        remove,
      ))
    )
      return
    setBusy(true)
    try {
      let location = null
      if (!remove) {
        if (!navigator.geolocation) throw Error('Location is unavailable in this browser.')
        const { coords } = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(
            resolve,
            () => reject(Error('Location unavailable. Check your browser permissions.')),
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 },
          ),
        )
        location = { latitude: +coords.latitude.toFixed(1), longitude: +coords.longitude.toFixed(1) }
      }
      updateUser(await send<User>('account/location', { location }, 'PUT'))
      notify(remove ? 'Shared location removed' : 'Approximate location shared')
    } catch (error) {
      notify(message(error), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="panel">
      <h3>Privacy & access</h3>
      <p className="desc">{visibilityNotice}</p>
      <label>
        Account ID
        <input readOnly value={user.id} onClick={(e) => e.currentTarget.select()} />
      </label>
      <button
        type="button"
        className="toggle"
        role="switch"
        disabled={busy}
        aria-checked={user.shareNetwork !== false}
        onClick={() => share('shareNetwork')}
      >
        Share network estimate{' '}
        <span>
          <i />
        </span>
      </button>
      <p className="desc">
        City, region and country inferred by the hosting network. VPNs can affect accuracy. This is
        separate from sharing a location below.
      </p>
      <button
        type="button"
        className="toggle"
        role="switch"
        disabled={busy}
        aria-checked={user.shareDevice !== false}
        onClick={() => share('shareDevice')}
      >
        Share extra device details{' '}
        <span>
          <i />
        </span>
      </button>
      <p className="desc">
        Platform, model if available, language, time zone, screen, system theme, app mode and touch
        support. A basic browser and OS summary remains visible.
      </p>
      {point && (
        <p>
          Shared {new Date(point.sharedAt).toLocaleDateString()} · {point.latitude}°, {point.longitude}°
        </p>
      )}
      <div className="tools wrap">
        <button type="button" className="filter" disabled={busy} onClick={() => change(false)}>
          <MapPin />
          {point ? 'Update location' : 'Share approximate location'}
        </button>
        {point && (
          <button type="button" className="danger" disabled={busy} onClick={() => change(true)}>
            Remove location
          </button>
        )}
      </div>
    </div>
  )
}
