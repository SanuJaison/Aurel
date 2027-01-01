import { ShieldCheck } from 'lucide-react'

export function PrivacyNotice() {
  return (
    <div className="privacy-note">
      <ShieldCheck aria-hidden="true" />
      <p>Aurel admins can view your profile, lists, notes, files, online status and basic sign-in details.</p>
    </div>
  )
}
