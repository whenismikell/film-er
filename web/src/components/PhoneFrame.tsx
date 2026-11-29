import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Landing } from './Landing'
import bezel from '../assets/iphone16-black.webp'

/** Apple's official iPhone 16 bezel (Design Resources > Product Bezels, Black, portrait), exported at 2x.
 *  Measured from the PNG at 3px/pt: body 453×912pt, screen cut-out 393×852pt at (30, 30), corner radius ≈56pt (fitted). */
const BODY_W = 453, BODY_H = 912, SCREEN_X = 30, SCREEN_Y = 30, SCREEN_R = 56

/** One build, two addresses, read once from the URL:
 *  /app/      the live app, opened from the landing page at the site root. On a phone it is the whole page from
 *             the first frame (no sheet sliding up, nothing behind it) and Done goes back to the landing; on a
 *             wide screen it stands alone in the iPhone frame. With `?embed` the landing's own iPhone frame holds
 *             it in an iframe, so only the screen is drawn, at the frame's insets (no stage, no second bezel).
 *  /legacy/   the first landing page, kept as it shipped: the pitch beside the phone, and on a phone the pitch
 *             with the app behind a "Demo app" button. */
const QUERY = new URLSearchParams(window.location.search)
const EMBED = QUERY.has('embed')
const LEGACY = window.location.pathname.startsWith('/legacy')

/** On wide screens the app sits inside a CSS iPhone 16 next to the landing copy; on a phone browser it
 *  fills the viewport and uses the real safe-area insets. */
export function PhoneFrame({ children }: { children: ReactNode }) {
  const [framed, setFramed] = useState(() => window.matchMedia('(min-width: 700px)').matches)
  const [scale, setScale] = useState(1)
  const [time, setTime] = useState(clock())
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 700px)')
    const onChange = () => { setFramed(mq.matches); setScale(Math.min(0.8, (window.innerHeight - 72) / BODY_H)) }
    onChange()
    mq.addEventListener('change', onChange); window.addEventListener('resize', onChange)
    const tick = setInterval(() => setTime(clock()), 15000)
    return () => { mq.removeEventListener('change', onChange); window.removeEventListener('resize', onChange); clearInterval(tick) }
  }, [])

  const statusbar = (
    <div className="statusbar" aria-hidden>
      <span className="statusbar-ear statusbar-time">{time}</span>
      <span className="statusbar-ear statusbar-right"><Cellular /><Wifi /><Battery /></span>
    </div>
  )
  // before the width test: the landing's iframe is 393px wide, which would otherwise read as a phone browser
  if (EMBED) return <div className="screen screen-framed">{statusbar}{children}<div className="homebar" aria-hidden /></div>
  if (!framed) return <MobileStage>{children}</MobileStage>
  return (
    <div className="stage">
      <div className="phone-slot" style={{ width: BODY_W * scale, height: BODY_H * scale }}>
        <div className="iphone" style={{ transform: `scale(${scale})` }}>
          <div className="iphone-shadow" aria-hidden />
          <div className="iphone-screen screen screen-framed" style={{ left: SCREEN_X, top: SCREEN_Y, borderRadius: SCREEN_R }}>
            {statusbar}
            {children}
            <div className="homebar" aria-hidden />
          </div>
          {/* the bezel sits over the screen; its cut-out (and the Dynamic Island) are part of the artwork */}
          <img className="bezel" src={bezel} alt="" width={BODY_W} height={BODY_H} draggable={false} />
        </div>
      </div>
      {LEGACY && <Landing />}
    </div>
  )
}
/** Phone browsers get the same pitch, stacked, with the app behind a "Demo app" button: it slides up as a
 *  full-screen sheet with a Done bar, like a UIKit full-screen cover. */
function MobileStage({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(!LEGACY)
  // the legacy page closes its sheet; the app returns to the landing (back when it is the page we came from, so
  // its scroll position holds)
  const done = () => {
    if (LEGACY) return setOpen(false)
    const from = document.referrer ? new URL(document.referrer) : null
    if (from && from.origin === window.location.origin && from.pathname === '/') window.history.back()
    else window.location.replace('/')
  }
  useEffect(() => {
    document.body.classList.toggle('sheet-open', open)
    // Safari tints both its bars from theme-color: the page base on the pitch, black behind the sheet
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', open ? '#000000' : '#0a0a0a')
    return () => document.body.classList.remove('sheet-open')
  }, [open])
  return (
    <div className="mstage">
      {LEGACY && <Landing mobile onDemo={() => setOpen(true)} />}
      <AnimatePresence initial={LEGACY}>
        {open && (
          <motion.div className="demo-sheet" role="dialog" aria-label="film-er demo"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', duration: 0.5, bounce: 0 }}>
            <div className="demo-bar">
              <span className="demo-bar-side" />
              <b>film-er demo</b>
              <button className="demo-done" onClick={done}>Done</button>
            </div>
            <div className="demo-body"><div className="screen screen-native screen-sheet">{children}</div></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
function clock() { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` }

/* SF Symbol look-alikes: cellularbars, wifi, battery.100 at status-bar size. */
function Cellular() {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
      <rect x="0" y="7.5" width="3.2" height="4.5" rx="1" /><rect x="4.7" y="5" width="3.2" height="7" rx="1" />
      <rect x="9.4" y="2.5" width="3.2" height="9.5" rx="1" /><rect x="14.1" y="0" width="3.2" height="12" rx="1" />
    </svg>
  )
}
function Wifi() {
  return (
    <svg width="17" height="12" viewBox="0 0 17 12" fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M1.3 4.2a10.4 10.4 0 0 1 14.4 0" strokeWidth="1.9" />
      <path d="M4.3 7.2a6.2 6.2 0 0 1 8.4 0" strokeWidth="1.9" />
      <circle cx="8.5" cy="10.3" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  )
}
function Battery() {
  return (
    <svg width="28" height="13" viewBox="0 0 28 13">
      <rect x="0.75" y="0.75" width="24" height="11.5" rx="3.6" fill="none" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.2" />
      <rect x="2.6" y="2.6" width="20.3" height="7.8" rx="2" fill="currentColor" />
      <path d="M26.3 4.4v4.2a2.2 2.2 0 0 0 0-4.2z" fill="currentColor" fillOpacity=".45" />
    </svg>
  )
}
