import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /api in `npm run dev` and `npm run preview`: the live site's API by default (the same catalogue the deployed
// page searches), or a local one with FILMER_API=http://localhost:8000 (which serves the routes without /api).
const local = process.env.FILMER_API
const api = {
  '/api': local
    ? { target: local, changeOrigin: true, rewrite: (path: string) => path.replace(/^\/api/, '') }
    : { target: 'https://film-er.michalismikellis.dev', changeOrigin: true },
}

// The React app lives at /app/ (and, as the first landing page, at /legacy/); the static landing page in site/
// is the site root. `npm run build` writes the app to dist/app/ and scripts/assemble.mjs lays the rest round it.
export default defineConfig({
  plugins: [react()],
  base: '/app/',
  build: { outDir: 'dist/app' },
  server: { port: 5173, proxy: api },
  preview: { proxy: api },
})
