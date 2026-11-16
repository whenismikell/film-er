import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Confetti } from '../components/Confetti'
import { Poster } from '../components/Poster'
import { ProviderPills } from '../components/ProviderPills'
import { providerSummary, runtimeText, titleLine, type Card } from '../lib/api'
import { reset, sendFeedback } from '../lib/session'
import { recordCompletedSession, settings } from '../lib/settings'
import { useStore } from '../lib/store'
import { Section } from './Swipe'

export function Pick({ card }: { card: Card }) {
  const st = useStore(settings)
  const reduce = useReducedMotion()
  const [confetti, setConfetti] = useState(false)
  const [askFeedback, setAskFeedback] = useState(false)
  const counted = useRef(false)
  useEffect(() => {
    if (!reduce) { setConfetti(true); const t = setTimeout(() => setConfetti(false), 11000); return () => clearTimeout(t) }
  }, [reduce])
  useEffect(() => { if (counted.current) return; counted.current = true; if (recordCompletedSession()) setAskFeedback(true) }, [])

  const rt = runtimeText(card)
  return (
    <div className="pick">
      <div className="pick-scroll">
        {/* inside the scroller so the glow travels with the poster instead of staying fixed behind the content */}
        <div className="ambient" aria-hidden>{card.poster && <img src={card.poster} alt="" />}</div>
        <div className="tonight">Tonight</div>
        <Poster url={card.poster} radius={28} className="pick-poster" />
        <h1 className="pick-title">{titleLine(card)}</h1>
        <div className="pick-meta">{rt && <span>{rt}</span>}{card.directors.length > 0 && <><span>·</span><span>{card.directors.join(', ')}</span></>}</div>
        {card.overview && <p className="pick-overview">{card.overview}</p>}
        <div className="pick-credits">
          {card.directors.length > 0 && <Section label="Directed by">{card.directors.join(', ')}</Section>}
          {card.cast.length > 0 && <Section label="Starring">{card.cast.join(', ')}</Section>}
        </div>
        {providerSummary(card).length ? (
          <div className="pick-pills"><ProviderPills card={card} region={st.region} showHeaders={false} /></div>
        ) : <div className="muted small">No streaming info for {st.region} right now.</div>}
        <button className="primary-btn" onClick={reset}>Start again</button>
      </div>
      {confetti && <Confetti duration={2} />}
      <AnimatePresence>{askFeedback && <FeedbackSheet onClose={() => setAskFeedback(false)} />}</AnimatePresence>
    </div>
  )
}

function FeedbackSheet({ onClose }: { onClose: () => void }) {
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  return (
    <motion.div className="alert-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="sheet feedback" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', duration: 0.45, bounce: 0.1 }}>
        <div className="sheet-bar"><button className="link-btn" onClick={onClose}>Skip</button><b>Quick feedback</b>
          <button className="link-btn strong" disabled={!stars} onClick={() => { void sendFeedback(stars, text); onClose() }}>Send</button></div>
        <div className="form-label">How good were tonight's suggestions?</div>
        <div className="stars">{[1, 2, 3, 4, 5].map((i) => <button key={i} className={`star-btn ${i <= stars ? 'on' : ''}`} onClick={() => setStars(i)} aria-label={`${i} stars`}>★</button>)}</div>
        <div className="form-label">Anything that felt off? (optional)</div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. too many action films, wanted slower ones" rows={3} />
      </motion.div>
    </motion.div>
  )
}
