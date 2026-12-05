import { useEffect, useState } from 'react'
import { theme as t } from '../theme'

// The app shell works offline (service worker), but data lives in Supabase,
// so tell people plainly when they're offline that changes won't save.
export default function OfflineBanner() {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false)

  useEffect(() => {
    const goOffline = () => setOffline(true)
    const goOnline = () => setOffline(false)
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
    }
  }, [])

  if (!offline) return null

  return (
    <div role="status" style={{
      position: 'fixed',
      top: 'calc(8px + env(safe-area-inset-top))',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 10000,
      padding: '8px 14px',
      borderRadius: 999,
      background: '#2b0f2a',
      color: '#fff',
      fontFamily: t.fonts.sans,
      fontSize: 13,
      boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
      maxWidth: 'calc(100vw - 24px)',
      boxSizing: 'border-box',
      textAlign: 'center',
    }}>
      You're offline — changes won't save until you reconnect
    </div>
  )
}
