import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from './App.jsx'
import { ThemeProvider } from './ThemeContext.jsx'
import SplashScreen from './components/SplashScreen'
import OfflineBanner from './components/OfflineBanner'
import './index.css'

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

// The marketing/waitlist site (gabspace.io) is a separate static deployment
// (see the gabspace-marketing repo) — this app only ever serves the product,
// regardless of hostname.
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
