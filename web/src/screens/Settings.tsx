import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { TARGETS, refreshRegions, regionName, setSetting, settings } from '../lib/settings'
import { useStore } from '../lib/store'

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const st = useStore(settings)
  useEffect(() => { if (open) void refreshRegions() }, [open])
  const regions = Array.from(new Set([...st.availableRegions, st.region])).sort((a, b) => regionName(a).localeCompare(regionName(b)))
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="alert-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="sheet settings" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', duration: 0.45, bounce: 0.1 }} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-bar"><span /><b>Settings</b><button className="glass pill-btn" onClick={onClose}>Done</button></div>
            <div className="group-label">Round length</div>
            <div className="segmented" role="radiogroup">
              {TARGETS.map((t) => (
                <button key={t} role="radio" aria-checked={st.target === t} className={st.target === t ? 'on' : ''} onClick={() => setSetting('target', t)}>
                  {st.target === t && <motion.span layoutId="seg-thumb" className="seg-thumb" transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }} />}
                  <span className="seg-label">{t}</span>
                </button>
              ))}
            </div>
            <div className="group-label">Where you watch</div>
            <div className="group">
              <label className="row"><span>Country</span>
                <select value={st.region} onChange={(e) => setSetting('region', e.target.value)}>
                  {regions.map((c) => <option key={c} value={c}>{regionName(c)}</option>)}
                </select>
              </label>
            </div>
            <div className="group">
              <label className="row"><span>Show helper screens</span>
                <button role="switch" aria-checked={st.showHelpers} className={`toggle ${st.showHelpers ? 'on' : ''}`} onClick={() => setSetting('showHelpers', !st.showHelpers)}><i /></button>
              </label>
            </div>
            <p className="footer-note">This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data by JustWatch.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
