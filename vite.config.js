import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // New builds install in the background and take over on the next
      // load; a stale tab that misses a chunk reloads itself (see main.jsx).
      registerType: 'autoUpdate',
      // Registered from main.jsx, and only on the web: the iOS/Android app
      // already ships every file, and a service worker there would keep
      // serving the old build after an app update.
      injectRegister: null,
      // public/site.webmanifest is the source of truth, linked from index.html.
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        globIgnores: ['favicon-candidates/**', 'favicon-*.html', 'GABBY.gif'],
        cleanupOutdatedCaches: true,
        // SPA routes fall back to the cached shell, but never server routes.
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/mcp/, /^\/\.well-known\//, /\.html$/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
