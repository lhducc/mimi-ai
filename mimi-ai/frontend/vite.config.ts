import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server: {
    proxy: {
      '/api': { target: process.env.MIMI_DEV_BACKEND_URL || 'http://127.0.0.1:8765', ws: true },
      '/partner-cinema/cinestar': {
        target: 'http://127.0.0.1:8088',
        rewrite: (path) => path.replace(/^\/partner-cinema\/cinestar/, '/api'),
      },
      '/partner-cinema/cgv': {
        target: 'http://127.0.0.1:8089',
        rewrite: (path) => path.replace(/^\/partner-cinema\/cgv/, '/api'),
      },
      '/partner-cinema/lotte': {
        target: 'http://127.0.0.1:8091',
        rewrite: (path) => path.replace(/^\/partner-cinema\/lotte/, '/api'),
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/*.ico'],
      manifest: {
        id: '/',
        name: 'MiMi — Bạn cứ nói, MiMi lo!',
        short_name: 'MiMi',
        description: 'Trợ lý MiMi: chọn phim, tìm ghế liền nhau và chuẩn bị món ngon.',
        lang: 'vi',
        start_url: '/?source=pwa#home',
        scope: '/',
        display: 'standalone',
        background_color: '#f6ebfc',
        theme_color: '#f6ebfc',
        icons: [
          {
            src: '/icons/pwa-192x192.png?v=2',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/pwa-512x512.png?v=2',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/maskable-icon-512x512.png?v=2',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^v$/],
        globPatterns: ['**/*.{js,css,html,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // A new deploy must reach open tabs on their next reload: an old bundle can be incompatible with the
        // backend (e.g. missing session.auth). Pages are never reloaded for the user, so unfinished forms stay.
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api(?:\/|$)/, /^\/\.well-known\//],
        runtimeCaching: [
          {
            urlPattern: ({ url, request, sameOrigin }) =>
              sameOrigin && url.pathname.startsWith('/assets/') && request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'mimi-artwork',
              expiration: { maxEntries: 48, maxAgeSeconds: 30 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
