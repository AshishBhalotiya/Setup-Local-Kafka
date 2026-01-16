import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Support dynamic ports via environment variables (for DevTools integration)
// Defaults: Backend 9450, Frontend 9451
const BACKEND_PORT = process.env.VITE_BACKEND_PORT || '9450'
const FRONTEND_PORT = process.env.VITE_FRONTEND_PORT || 9451

export default defineConfig({
  plugins: [react()],
  server: {
    port: FRONTEND_PORT,
    host: true,
    strictPort: false,  // Allow fallback to another port if busy
    proxy: {
      '/api': {
        target: `http://localhost:${BACKEND_PORT}`,
        changeOrigin: true,
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
})
