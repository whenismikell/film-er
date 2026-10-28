import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ShardBurst } from '../components/Confetti'
import { ProgressiveBlur } from '../components/ProgressiveBlur'
import { runtimeText, titleLine, type Card } from '../lib/api'
import { choose, session, totalDuels } from '../lib/session'
import { settings } from '../lib/settings'
import { useStore } from '../lib/store'

const crash = { type: 'spring' as const, duration: 0.38, bounce: 0.55 }

export function Showdown() {
  const s = useStore(session)
  const st = useStore(settings)
  const reduce = useReducedMotion()
  const [showIntro, setShowIntro] = useState(st.showHelpers)
  const [entered, setEntered] = useState(!st.showHelpers)
  const [top, setTop] = useState<Card | null>(null)
  const [bottom, setBottom] = useState<Card | null>(null)
  const [championOnTop, setChampionOnTop] = useState(true)
  const [chosen, setChosen] = useState<number | null>(null)

  useEffect(() => {
    if (!top && s.champion && s.challengers[0]) { setTop(s.champion); setBottom(s.challengers[0]); setChampionOnTop(true) }
  }, [s.champion, s.challengers, top])

  const pick = (winner: Card) => {
    if (!entered || !top || !bottom) return
    const winnerIsTop = winner.tmdb_id === top.tmdb_id
    setChosen(winner.tmdb_id)
    navigator.vibrate?.(8)
    choose(winner)
    const next = session.get().challengers[0]
    if (!next) return
    if (winnerIsTop) setBottom(next); else setTop(next)
    setChampionOnTop(winnerIsTop)
  }

  const duelNo = Math.min(s.duels.length + 1, Math.max(totalDuels(), 1))
  return (
    <div className="showdown">
      {top && bottom ? (
        <div className="slots">
          <Slot card={top} isTop champion={championOnTop && s.duels.length > 0} entered={entered} chosen={chosen === top.tmdb_id} onPick={pick} />
          <Slot card={bottom} isTop={false} champion={!championOnTop && s.duels.length > 0} entered={entered} chosen={chosen === bottom.tmdb_id} onPick={pick} />
          <AnimatePresence>{entered && <motion.div className="vs-pill glass" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>vs</motion.div>}</AnimatePresence>
        </div>
      ) : <div className="deck-loading">Locking in tonight's film…</div>}

      <div className="showdown-header">
        <b>Would you rather watch…</b>
        <small>Duel {duelNo} of {totalDuels()}</small>
      </div>

      <AnimatePresence>
        {showIntro && (
          <motion.div className="intro-overlay" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
            onClick={() => { setShowIntro(false); setEntered(true); navigator.vibrate?.(30) }}>
            <Intro animated={!reduce} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Slot({ card, isTop, champion, entered, chosen, onPick }: { card: Card; isTop: boolean; champion: boolean; entered: boolean; chosen: boolean; onPick: (c: Card) => void }) {
  const off = isTop ? '-120%' : '120%'
  return (
    <motion.div className={`slot ${isTop ? 'slot-top' : 'slot-bottom'}`} animate={{ x: entered ? 0 : off }} initial={false} transition={{ ...crash, delay: isTop ? 0 : 0.03 }}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.button key={card.tmdb_id} className="slot-inner" initial={{ x: off }} animate={{ x: 0, scale: chosen ? 1.02 : 1 }} exit={{ x: off, opacity: 0 }} transition={crash}
          onClick={() => onPick(card)} aria-label={titleLine(card)}>
          {card.poster && <img src={card.poster} alt="" draggable={false} />}
          {isTop && <><ProgressiveBlur edge="top" coverage={0.24} maxRadius={18} /><div className="slot-scrim top" /></>}
          <ProgressiveBlur edge="bottom" coverage={0.3} maxRadius={18} />
          <div className="slot-scrim bottom" />
          <div className="slot-labels">
            <div className="slot-title">{titleLine(card)}</div>
            {runtimeText(card) && <div className="slot-meta">{runtimeText(card)}</div>}
          </div>
          <AnimatePresence>
            {champion && (
              <motion.div className={`champion glass ${isTop ? 'under-header' : ''}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
                <span>🔥</span> Champion
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </AnimatePresence>
    </motion.div>
  )
}

function Intro({ animated }: { animated: boolean }) {
  const [lettersIn, setLettersIn] = useState(!animated)
  useEffect(() => { if (animated) { const t = setTimeout(() => setLettersIn(true), 120); return () => clearTimeout(t) } }, [animated])
  const slam = { type: 'spring' as const, duration: 0.26, bounce: 0.42 }
  return (
    <div className="intro">
      <div className="burst-wrap">
        <motion.svg viewBox="-60 -60 120 120" className="burst" animate={{ scale: lettersIn ? 1 : 0.6 }} transition={{ type: 'spring', duration: 0.4, bounce: 0.5 }}>
          <path d={burstPath(18, 56, 0.8)} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" transform="rotate(-8)" />
        </motion.svg>
        <div className="vs-letters">
          <motion.span style={{ y: -7 }} animate={{ x: lettersIn ? 0 : -320 }} initial={{ x: -320 }} transition={slam}>V</motion.span>
          <motion.span style={{ y: 7 }} animate={{ x: lettersIn ? 0 : 320 }} initial={{ x: 320 }} transition={{ ...slam, delay: 0.02 }}>S</motion.span>
        </div>
        {lettersIn && animated && <ShardBurst delay={0.16} />}
      </div>
      <h2>Showdown!</h2>
      <p>Select at each round the most probable film to watch for tonight!</p>
    </div>
  )
}

/** Comic burst outline, same rhythm as the iOS BurstShape. */
function burstPath(points: number, r: number, inner: number): string {
  const jitter = [1, 0.93, 1.04, 0.9, 1, 0.96, 1.06, 0.92, 0.98, 1.03, 0.9, 1]
  let d = ''
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2
    const outer = i % 2 === 0
    const radius = (outer ? r : r * inner) * (outer ? jitter[(i / 2) % jitter.length] : 1)
    d += `${i === 0 ? 'M' : 'L'}${(Math.cos(a) * radius).toFixed(1)} ${(Math.sin(a) * radius).toFixed(1)} `
  }
  return d + 'Z'
}
