import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Film, Gear, Magnifier, Spinner, XMark } from '../components/Icons'
import { Poster } from '../components/Poster'
import { ProgressiveBlur } from '../components/ProgressiveBlur'
import { TextMorph } from '../components/TextMorph'
import { api, type SearchHit } from '../lib/api'
import { session, start } from '../lib/session'
import { settings } from '../lib/settings'
import { useStore } from '../lib/store'
import { SettingsSheet } from './Settings'

let hasMorphed = false

export function Seed() {
  const s = useStore(session)
  const st = useStore(settings)
  const [title, setTitle] = useState(hasMorphed ? 'film—er' : 'film')
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [searching, setSearching] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (hasMorphed) return
    const t = setTimeout(() => { setTitle('film—er'); hasMorphed = true }, 2500)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const q = query.trim()
    if (!q) { setHits([]); return }
    let cancelled = false
    setSearching(true)
    const t = setTimeout(async () => {
      try { const r = await api.search(q); if (!cancelled) setHits(r) }
      catch (e) { if (!cancelled) session.set({ error: `Search failed: ${(e as Error).message}` }) }
      finally { if (!cancelled) setSearching(false) }
    }, 250)
    return () => { cancelled = true; clearTimeout(t) }
  }, [query])

  const openSearch = () => { setOpen(true); setTimeout(() => input.current?.focus(), 80) }
  const closeSearch = () => { setQuery(''); setHits([]); setOpen(false) }
  const pick = (hit: SearchHit) => { input.current?.blur(); start(hit) }
  const q = query.trim()

  return (
    <div className="seed">
      <header className="seed-header">
        <TextMorph text={title} className="seed-title" />
        <button className="icon-btn" onClick={openSearch} aria-label="Search for a film"><Magnifier /></button>
        <button className="icon-btn" onClick={() => setShowSettings(true)} aria-label="Settings"><Gear /></button>
      </header>
      <div className="rule" />
      <div className="intro">
        <Film width={60} height={60} strokeWidth={1.2} className="tint" />
        <h2>Start with a film you love.</h2>
        <p>Swipe through films with the same vibe until you have {st.target} you'd watch. Then pick tonight's.</p>
        <button className="cta" onClick={openSearch}><Magnifier width={18} height={18} /> Choose a film</button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div className="search-overlay" initial={{ y: '-100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.19, ease: 'easeOut' }}>
            <div className="search-band">
              <ProgressiveBlur edge="top" coverage={1} maxRadius={18} />
              <div className="search-row">
                <div className="search-field glass">
                  <Magnifier width={18} height={18} className="muted" />
                  <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="A film you love"
                    autoCapitalize="words" autoCorrect="off" enterKeyHint="search" />
                  {query && <button className="clear" onClick={() => setQuery('')} aria-label="Clear"><XMark width={16} height={16} /></button>}
                </div>
                <button className="link-btn" onClick={closeSearch}>Cancel</button>
              </div>
            </div>
            {q && hits.length > 0 ? (
              <ul className="results">
                {hits.slice(0, 8).map((hit) => {
                  const starting = s.phase.kind === 'starting' && s.phase.seed.tmdb_id === hit.tmdb_id
                  return (
                    <li key={hit.tmdb_id}>
                      <button className="result" onClick={() => pick(hit)} disabled={s.phase.kind !== 'seed'}>
                        <Poster url={hit.poster} radius={8} className="result-poster" />
                        <span className="result-text"><b>{hit.title}</b>{hit.year && <small>{hit.year}</small>}</span>
                        {starting ? <Spinner width={20} height={20} className="muted" /> : <ArrowRight className="tint" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : q && !searching ? (
              <div className="results empty">No results for “{q}”</div>
            ) : (
              <div className="search-void" onClick={closeSearch} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <SettingsSheet open={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  )
}
