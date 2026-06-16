import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Production build is served from https://<user>.github.io/level-up/;
  // dev server stays at root so the local preview works normally.
  base: command === 'build' ? '/level-up/' : '/',
  plugins: [react()],
  server: {
    // Honour the PORT env var injected by Claude Preview (autoPort)
    port: process.env.PORT ? parseInt(process.env.PORT) : 5173,
    strictPort: false,
  },
}))
