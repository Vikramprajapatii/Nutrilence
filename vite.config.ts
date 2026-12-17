import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Progressive Web App support (installable + offline app shell).
      // Only static application assets are cached. Authentication, database,
      // payment and AI-analysis requests are NEVER cached (see runtimeCaching).
      VitePWA({
        // Registration is handled manually in src/components/pwa/PWAReloadPrompt.tsx
        // so we can show a safe "update available" prompt instead of a silent reload.
        injectRegister: null,
        registerType: 'prompt',
        // Keep the service worker OFF during `vite dev` so hot-reloaded modules
        // are never cached. Test the PWA with `npm run build && npm run preview`.
        devOptions: { enabled: false },
        // Extra public files to precache (the manifest icons are added automatically).
        includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon-32x32.png'],
        manifest: {
          id: '/',
          name: 'NutriLens',
          short_name: 'NutriLens',
          description: 'AI-powered food nutrition analyzer.',
          // Preserves the existing hash-router behaviour: the root URL resolves
          // to the landing page (empty hash) exactly as it does today.
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'any',
          theme_color: '#059669',
          background_color: '#F8F9FA',
          lang: 'en',
          dir: 'ltr',
          categories: ['health', 'food', 'lifestyle'],
          icons: [
            { src: '/icons/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Precache the app shell (HTML/JS/CSS) and the generated icons only.
          // The manifest icons are added automatically; the large source logo and
          // content images are cached on-demand by the runtime rule below, which
          // keeps the install size small for low-storage devices.
          globPatterns: ['**/*.{js,css,html,ico,svg,woff2}'],
          // Serve the cached single-page-app shell for every in-app route so the
          // UI can boot offline and show the dedicated offline screen.
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [/^\/functions\//, /^\/rest\//, /^\/auth\//],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          // Updates are applied only when the user accepts the prompt, so an
          // in-progress login or payment flow is never interrupted.
          skipWaiting: false,
          runtimeCaching: [
            {
              // Google Fonts stylesheets (brand typography) — safe to cache.
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'nutrilens-google-fonts-css',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Google Fonts webfont files — immutable, safe to cache.
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'nutrilens-google-fonts',
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Same-origin static imagery only (build assets + generated icons).
              // Uses sameOrigin so cross-origin user media can never match.
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin && /^\/(assets|icons)\//.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'nutrilens-static-images',
                expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },

            // ---- Never cache sensitive / dynamic data (NetworkOnly) ----
            {
              // Supabase: auth tokens, database reads and Edge Functions.
              urlPattern: /^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              // FamGateway payment creation + verification endpoints.
              urlPattern: /^https:\/\/([a-z0-9-]+\.)?famgateway\.in\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              // AI model providers (food image analysis responses).
              urlPattern: /^https:\/\/(generativelanguage|aiplatform)\.googleapis\.com\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              // Cloudinary upload API and delivered media (may be user-specific).
              urlPattern: /^https:\/\/(api|res)\.cloudinary\.com\/.*/i,
              handler: 'NetworkOnly',
            },
            // Any non-GET request (payments, uploads, AI submissions, auth) is
            // never cached, regardless of host.
            { urlPattern: /.*/i, method: 'POST', handler: 'NetworkOnly' },
            { urlPattern: /.*/i, method: 'PUT', handler: 'NetworkOnly' },
            { urlPattern: /.*/i, method: 'PATCH', handler: 'NetworkOnly' },
            { urlPattern: /.*/i, method: 'DELETE', handler: 'NetworkOnly' },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
