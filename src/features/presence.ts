import { useEffect } from 'react'
import { send, type User } from '../core'

// Only keep the current unlocked session's online timestamp up to date.
export function usePresence(user: User | null) {
  const id = user?.id
  useEffect(() => {
    if (!id || import.meta.env.MODE === 'viewer') return
    function beat() {
      if (!document.hidden && navigator.onLine) void send('account/presence', {}).catch(() => {})
    }
    beat()
    const timer = setInterval(beat, 30000)
    window.addEventListener('online', beat)
    document.addEventListener('visibilitychange', beat)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', beat)
      document.removeEventListener('visibilitychange', beat)
    }
  }, [id])
}
