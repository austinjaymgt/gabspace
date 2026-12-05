import { theme as t } from '../theme'

// Shown while a page's code chunk loads. The text fades in after a short
// delay so quick loads (the usual case once the service worker has cached
// everything) don't flash anything at all.
export default function PageLoading() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <style>{`@keyframes page-loading-in { from { opacity: 0 } to { opacity: 1 } }`}</style>
      <p style={{
        margin: 0,
        fontFamily: t.fonts.sans,
        fontSize: t.fontSizes.sm,
        color: t.colors.textTertiary,
        opacity: 0,
        animation: 'page-loading-in 300ms ease 400ms forwards',
      }}>
        loading…
      </p>
    </div>
  )
}
