import { useState } from 'react'
import { MapPin, ShieldCheck } from 'lucide-react'
import { confirmAction, message, notify, send, updateUser, useSpace, type User } from '../core'

const access = 'Aurel admins can view your profile, lists, notes and files.'

export function PrivacyNotice() {
  return (
    <div className="privacy-note">
      <ShieldCheck aria-hidden="true" />
      <div>
        <p>{access} Unlocking shares your online status, device and estimated location by default.</p>
        <details>
          <summary>Sharing options</summary>
          <p>
            In Settings → Privacy &amp; access, you can turn off network estimates and extra device
            details. Sharing coordinates is optional.
          </p>
        </details>
      </div>
    </div>
  )
}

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
    <div className="panel privacy-panel">
      <h3>Privacy & access</h3>
      <p className="desc">
        {access} When you unlock, they also see your online status, browser, operating system and
        anything you share below.
      </p>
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
        Your network estimates your city, region and country. VPNs can affect accuracy.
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
        Platform, model if available, language, time zone, screen, theme, app mode and touch support.
      </p>
      <p className="desc">Sharing rounded coordinates is optional and separate from network estimates.</p>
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
