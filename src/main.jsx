import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './ThemeContext.jsx'
import SplashScreen from './components/SplashScreen'
import OfflineBanner from './components/OfflineBanner'
import { isNative, initNativeShell } from './lib/native'
import './index.css'

if (isNative) {
  initNativeShell()
} else {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }))
}

// After a deploy, a tab still running the old build can ask for a page chunk
// whose hashed filename no longer exists. Reload once to pick up the new
// build instead of leaving the page blank. The sessionStorage flag stops a
// reload loop if the chunk is genuinely unreachable (e.g. offline).
window.addEventListener('vite:preloadError', (event) => {
  if (sessionStorage.getItem('gabspace:chunk-reload')) return
  sessionStorage.setItem('gabspace:chunk-reload', '1')
  event.preventDefault()
  window.location.reload()
})
window.addEventListener('load', () => {
  setTimeout(() => sessionStorage.removeItem('gabspace:chunk-reload'), 10000)
})

// Without these the Supabase client throws on import and the page goes
// blank; say so on screen instead (most often a Vercel environment that
// lacks the variables, e.g. Preview).
const missingEnv = [
  !import.meta.env.VITE_SUPABASE_URL && 'VITE_SUPABASE_URL',
  !import.meta.env.VITE_SUPABASE_ANON_KEY && 'VITE_SUPABASE_ANON_KEY',
].filter(Boolean)

if (missingEnv.length) {
  createRoot(document.getElementById('root')).render(
    <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif', color: '#2b0f2a', lineHeight: 1.5 }}>
      <h1 style={{ fontSize: 20 }}>gabspace can't start</h1>
      <p>This build is missing: <strong>{missingEnv.join(', ')}</strong>.</p>
      <p>Add them for this environment in Vercel (Settings → Environment Variables), then redeploy.</p>
    </div>
  )
} else {
  renderApp()
}

async function renderApp() {
  // The marketing/waitlist site (gabspace.io) is a separate static deployment
  // (see the gabspace-marketing repo) — this app only ever serves the product,
  // regardless of hostname.
  const { default: App } = await import('./App.jsx')
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <ThemeProvider>
        <BrowserRouter>
          <OfflineBanner />
          {/* Catches full-screen pages (Home, Get Started, client portal, OAuth
              consent) while their chunk loads; in-workspace pages have their
              own lighter fallback in App. */}
          <Suspense fallback={<SplashScreen />}>
            <Routes>
              <Route path="/*" element={<App />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ThemeProvider>
    </StrictMode>
  )
}
