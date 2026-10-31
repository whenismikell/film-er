import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Landing } from './Landing'

/** iPhone 16 geometry in points: 393×852 screen, 59pt top / 34pt bottom safe areas, 55pt screen radius. */
const BODY_W = 433, BODY_H = 892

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

  if (!framed) return <MobileStage>{children}</MobileStage>
  return (
    <div className="stage">
      <div className="phone-slot" style={{ width: BODY_W * scale, height: BODY_H * scale }}>
        <div className="iphone" style={{ transform: `scale(${scale})` }}>
          <span className="btn-action" aria-hidden /><span className="btn-vol-up" aria-hidden /><span className="btn-vol-down" aria-hidden />
          <span className="btn-power" aria-hidden /><span className="btn-camera" aria-hidden />
          <div className="iphone-screen screen screen-framed">
            <div className="statusbar" aria-hidden>
              <span className="statusbar-ear statusbar-time">{time}</span>
              <span className="statusbar-ear statusbar-right"><Cellular /><Wifi /><Battery /></span>
            </div>
            <div className="island" aria-hidden />
            {children}
            <div className="homebar" aria-hidden />
          </div>
        </div>
      </div>
      <Landing />
    </div>
  )
}
/** Phone browsers get the same pitch, stacked, with the app behind a "Demo app" button: it slides up as a
 *  full-screen sheet with a Done bar, like a UIKit full-screen cover. */
function MobileStage({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    document.body.classList.toggle('sheet-open', open)
    // No theme-color on the pitch (Safari samples the page's top rows); a black one only while the sheet is up
    document.querySelector('meta[name="theme-color"]')?.remove()
    if (open) { const m = document.createElement('meta'); m.name = 'theme-color'; m.content = '#000000'; document.head.appendChild(m) }
    return () => document.body.classList.remove('sheet-open')
  }, [open])
  return (
    <div className="mstage">
      <div className="mbg" aria-hidden />
      <Landing mobile onDemo={() => setOpen(true)} />
      <AnimatePresence>
        {open && (
          <motion.div className="demo-sheet" role="dialog" aria-label="film-er demo"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', duration: 0.5, bounce: 0 }}>
            <div className="demo-bar">
              <span className="demo-bar-side" />
              <b>film-er demo</b>
              <button className="demo-done" onClick={() => setOpen(false)}>Done</button>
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
