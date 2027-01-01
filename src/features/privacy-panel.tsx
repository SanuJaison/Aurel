import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { confirmAction, message, notify, send, updateUser, useSpace, type User } from '../core'

export const visibilityNotice =
  'Authorized Aurel administrators can review your profile, list entries, notes, uploaded files and device information. Location sharing is optional.'

export function PrivacyPanel() {
  const { user } = useSpace()
  const point = user.sharedLocation
  const [busy, setBusy] = useState(false)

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
