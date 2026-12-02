import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Backend Laravel Docker app port (compose.yaml: ${APP_PORT:-8000}:8000).
// Keep this the single source of truth for the dev proxy target.
const API_PROXY_TARGET = 'http://localhost:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // Forward /api/* to the Laravel app so the browser only talks to the
      // Vite origin — no backend CORS changes needed in development.
      // Production still needs proper CORS config or same-origin deployment.
      '/api': {
        target: API_PROXY_TARGET,
        changeOrigin: true,
      },
    },
  },
  preview: {
    // Allow tunnel hosts (e.g. pinggy/localhost.run) for temporary previews.
    // Dev-only: the preview server is never used for production.
    allowedHosts: true,
  },
})
