import { useEffect, useState, type ReactNode } from 'react'

/** On wide screens the app sits inside a CSS iPhone frame with a fake status bar; on a phone browser it
 *  fills the viewport and uses the real safe-area insets. */
export function PhoneFrame({ children }: { children: ReactNode }) {
  const [framed, setFramed] = useState(() => window.matchMedia('(min-width: 700px)').matches)
  const [scale, setScale] = useState(1)
  const [time, setTime] = useState(clock())
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 700px)')
    const onChange = () => { setFramed(mq.matches); setScale(Math.min(1, (window.innerHeight - 48) / 900)) }
    onChange()
    mq.addEventListener('change', onChange); window.addEventListener('resize', onChange)
    const tick = setInterval(() => setTime(clock()), 15000)
    return () => { mq.removeEventListener('change', onChange); window.removeEventListener('resize', onChange); clearInterval(tick) }
  }, [])

  if (!framed) return <div className="screen screen-native">{children}</div>
  return (
    <div className="stage">
      <div className="iphone" style={{ transform: `scale(${scale})` }}>
        <div className="iphone-screen screen screen-framed">
          <div className="statusbar" aria-hidden>
            <span className="statusbar-time">{time}</span>
            <span className="statusbar-right">●●●● <b>⌔</b> <i className="battery" /></span>
          </div>
          <div className="island" aria-hidden />
          {children}
          <div className="homebar" aria-hidden />
        </div>
      </div>
    </div>
  )
}
function clock() { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` }
