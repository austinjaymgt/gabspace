// The iOS and Android apps load gabspace from their own local origins and
// call these /api functions on app.gabspace.io, so the browser engine inside
// the app needs CORS permission. The website itself is same-origin and
// doesn't need any of this.
const APP_ORIGINS = new Set([
  'capacitor://localhost', // iOS app
  'https://localhost', // Android app
])

// Returns true when it fully answered a CORS preflight request.
export function allowAppCors(req, res) {
  const origin = req.headers.origin
  if (APP_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type')
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return true
  }
  return false
}
