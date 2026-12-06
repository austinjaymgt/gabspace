// Everything that differs when gabspace runs inside the iOS/Android app
// (Capacitor) instead of a browser. On the web every helper here falls back
// to the browser behaviour, so callers don't need their own checks.
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Share } from '@capacitor/share'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'

export const isNative = Capacitor.isNativePlatform()

// Inside the app the page's own origin is capacitor://localhost (iOS) or
// https://localhost (Android), which means nothing to anyone else.
export const PUBLIC_ORIGIN = 'https://app.gabspace.io'

// Origin for links that leave the app: shared portal/invoice links and the
// return address in sign-up and password-reset emails.
export function publicOrigin() {
  return isNative ? PUBLIC_ORIGIN : window.location.origin
}

// The /api serverless functions live on app.gabspace.io, not in the app bundle.
export function apiUrl(path) {
  return isNative ? PUBLIC_ORIGIN + path : path
}

// Opens the phone's share sheet in the app; copies to the clipboard on the
// web. Returns 'shared' or 'copied' so callers can show the right feedback.
export async function shareOrCopy({ url, title }) {
  if (isNative) {
    try {
      await Share.share({ url, title })
    } catch {
      // The user closed the share sheet; nothing to report.
    }
    return 'shared'
  }
  await navigator.clipboard.writeText(url)
  return 'copied'
}

// Status bar text colour: light over dark screens (dark theme, or the dark
// sign-in/Home pages via PageBackdrop), dark everywhere else.
let themeIsDark = false
let darkPages = 0
function applyStatusBar() {
  if (!isNative) return
  const dark = themeIsDark || darkPages > 0
  StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {})
}
export function setThemeIsDark(value) {
  themeIsDark = value
  applyStatusBar()
}
export function enterDarkPage() {
  darkPages += 1
  applyStatusBar()
  return () => {
    darkPages -= 1
    applyStatusBar()
  }
}

// When a link to app.gabspace.io opens the app (a password-reset or sign-up
// email, a portal link), load the same path inside the app so the usual
// URL handling runs: Supabase reads its tokens from the URL on start-up,
// and App reads ?portal= and the like.
function openAppLink(url) {
  let link
  try { link = new URL(url) } catch { return }
  if (link.host !== new URL(PUBLIC_ORIGIN).host) return
  const target = window.location.origin + link.pathname + link.search + link.hash
  const here = window.location.origin + window.location.pathname + window.location.search
  if (here === window.location.origin + link.pathname + link.search) {
    // Only the #hash differs, which on its own wouldn't reload the page.
    window.location.replace(target)
    window.location.reload()
  } else {
    window.location.href = target
  }
}

// Called once at start-up, inside the app only.
export function initNativeShell() {
  if (!isNative) return
  App.addListener('appUrlOpen', ({ url }) => openAppLink(url))
  applyStatusBar()
  // capacitor.config.json keeps the native splash up until the web app has
  // drawn its own (matching) splash, so there's no blank flash between them.
  requestAnimationFrame(() => SplashScreen.hide().catch(() => {}))
}
