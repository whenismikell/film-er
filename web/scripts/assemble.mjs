// Assembles the deployed site in dist/ after `vite build` has written the React app to dist/app/:
//
//   dist/            the landing page (web/site, minus its TypeScript sources)       -> /
//   dist/app/        the React web app (Vite, base /app/)                             -> /app/
//   dist/legacy/     the same app's entry page, which there shows the first landing   -> /legacy/
//
// The legacy entry is a copy of the app's index.html: its asset links are absolute (/app/assets/...), and the
// app reads its path to tell the two apart (src/components/PhoneFrame.tsx).
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join, sep } from 'node:path'

const dist = 'dist'

// clear everything but the fresh app build
for (const entry of readdirSync(dist)) if (entry !== 'app') rmSync(join(dist, entry), { recursive: true, force: true })

// the site's TypeScript sources and any hidden file (.DS_Store, tool state) stay behind
cpSync('site', dist, { recursive: true, filter: src => !src.split(sep).some(part => part === 'src' || part.startsWith('.')) })

mkdirSync(join(dist, 'legacy'), { recursive: true })
cpSync(join(dist, 'app', 'index.html'), join(dist, 'legacy', 'index.html'))

console.log('site assembled: dist/ (landing), dist/app/ (app), dist/legacy/ (first landing)')
