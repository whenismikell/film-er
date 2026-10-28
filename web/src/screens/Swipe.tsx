import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { grab } from '../lib/gesture'
import { useEffect, useState } from 'react'
import { FlipCard } from '../components/FlipCard'
import { Flag, Heart, Star, XMark } from '../components/Icons'
import { Poster } from '../components/Poster'
import { ProgressiveBlur } from '../components/ProgressiveBlur'
import { ProviderPills } from '../components/ProviderPills'
import { TapHint } from '../components/TapHint'
import { runtimeText, titleLine, type Card } from '../lib/api'
import { canFinishEarly, finishEarly, reset, session, showStreakNudge, swipe, target } from '../lib/session'
import { settings } from '../lib/settings'
import { useStore } from '../lib/store'

export function Swipe() {
  useEffect(() => grab.end, [])
  const s = useStore(session)
  const st = useStore(settings)
  const [flipped, setFlipped] = useState(false)
  const [leaving, setLeaving] = useState<number | null>(null)
  const [showHint, setShowHint] = useState(st.showHelpers)
  const [confirm, setConfirm] = useState(false)
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-11, 11])
  const yesOpacity = useTransform(x, [30, 110], [0, 1])
  const noOpacity = useTransform(x, [-30, -110], [0, 1])
  const top = s.queue[0]
  const seedLine = s.session ? titleLine(s.session.seed) : ''

  useEffect(() => { setShowHint(st.showHelpers) }, [st.showHelpers])

  const commit = (card: Card, right: boolean) => {
    if (leaving !== null) return
    setLeaving(card.tmdb_id)
    navigator.vibrate?.(12)
    animate(x, right ? 700 : -700, { duration: 0.28, ease: 'easeOut' }).then(() => {
      swipe(card, right ? 'right' : 'left')
      x.set(0); setFlipped(false); setLeaving(null)
    })
  }

  return (
    <div className="swipe">
      <header className="swipe-header">
        <button className="glass-circle small" onClick={() => setConfirm(true)} aria-label="Leave session"><XMark width={18} height={18} /></button>
        <div className="swipe-title"><b>Like {seedLine}</b><small>{s.shortlistCount} of {target()} to watch</small></div>
        <span style={{ width: 36 }} />
      </header>
      <div className="progress"><motion.div className="progress-fill" animate={{ width: `${(100 * s.shortlistCount) / target()}%` }} /></div>
      <AnimatePresence>
        {showStreakNudge() && (
          <motion.button className="nudge glass" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} onClick={finishEarly}>
            <Flag width={14} height={14} /> Tough seed? Pick from your {s.shortlistCount} so far
          </motion.button>
        )}
      </AnimatePresence>

      <div className="deck">
        {!top && <div className="deck-loading"><span className="spinner-dot" /></div>}
        {s.queue.slice(0, 2).map((card, i) => {
          const isTop = i === 0
          return (
            <motion.div key={card.tmdb_id} className={`card-slot${isTop ? ' top' : ''}`}
              style={isTop ? { x, rotate } : undefined}
              initial={isTop ? false : { scale: 0.88, y: 30, opacity: 0 }}
              animate={isTop ? { scale: 1, y: 0, opacity: 1 } : { scale: 0.94, y: 14, opacity: flipped ? 0 : 1 }}
              transition={isTop ? { type: 'spring', duration: 0.55, bounce: 0.22 } : { type: 'spring', duration: 0.5, bounce: 0.1, opacity: { duration: flipped ? 0.08 : 0.25, delay: flipped ? 0 : 0.15 } }}
              drag={isTop && !showHint && leaving === null ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={1} dragMomentum={false}
              onDragStart={grab.start}
              onDragEnd={(_, info) => {
                grab.end()
                const projected = info.offset.x + info.velocity.x * 0.2
                if (Math.abs(projected) > 176 || Math.abs(info.offset.x) > 110) commit(card, projected > 0 || info.offset.x > 0)
                else animate(x, 0, { type: 'spring', duration: 0.45, bounce: 0.35 })
              }}
              onTap={() => { if (isTop && !showHint) setFlipped((f) => !f) }}>
              <CardFace card={card} flipped={isTop && flipped} region={st.region} />
              {isTop && <>
                <motion.div className="stamp yes" style={{ opacity: yesOpacity }}>WOULD WATCH</motion.div>
                <motion.div className="stamp no" style={{ opacity: noOpacity }}>NOPE</motion.div>
                <AnimatePresence>{showHint && <motion.div key="hint" className="hint-layer" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}><TapHint onDismiss={() => setShowHint(false)} /></motion.div>}</AnimatePresence>
              </>}
            </motion.div>
          )
        })}
      </div>

      <div className="controls">
        <button className="glass-circle" disabled={!top || leaving !== null || showHint} onClick={() => top && commit(top, false)} aria-label="Not tonight"><XMark className="red" /></button>
        <button className="glass-circle" disabled={!canFinishEarly()} onClick={finishEarly} aria-label="Go to showdown now"><Flag /></button>
        <button className="glass-circle" disabled={!top || leaving !== null || showHint} onClick={() => top && commit(top, true)} aria-label="Would watch"><Heart className="green" /></button>
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div className="alert-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirm(false)}>
            <motion.div className="sheet-actions" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} onClick={(e) => e.stopPropagation()}>
              <div className="sheet-actions-title">Leave this session?</div>
              <button className="sheet-action destructive" onClick={reset}>Start over</button>
              <button className="sheet-action" onClick={() => setConfirm(false)}>Cancel</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function CardFace({ card, flipped, region }: { card: Card; flipped: boolean; region: string }) {
  const rt = runtimeText(card)
  return (
    <FlipCard flipped={flipped}
      front={
        <Poster url={card.poster} radius={24} className="card-poster">
          <ProgressiveBlur edge="bottom" coverage={0.26} maxRadius={18} />
          <div className="card-scrim" />
          <div className="card-labels">
            <div className="card-title">{titleLine(card)}</div>
            <div className="card-meta">
              {rt && <span>{rt}</span>}
              {card.vote_average ? <><span>·</span><span className="meta-star"><Star width={13} height={13} /> {card.vote_average.toFixed(1)}</span></> : null}
              {card.original_title && card.original_title !== card.title && <><span>·</span><span className="ellipsis">{card.original_title}</span></>}
            </div>
          </div>
        </Poster>
      }
      back={
        <div className="card-back">
          <div className="card-back-scroll">
            <div className="card-title dark">{titleLine(card)}</div>
            {card.overview && <Section label="Summary">{card.overview}</Section>}
            {card.directors.length > 0 && <Section label="Directed by">{card.directors.join(', ')}</Section>}
            {card.cast.length > 0 && <Section label="Starring">{card.cast.join(', ')}</Section>}
            {card.genres.length > 0 && <Section label="Genres">{card.genres.join(' · ')}</Section>}
            <ProviderPills card={card} region={region} />
          </div>
        </div>
      }
    />
  )
}

export function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="section"><div className="section-label">{label}</div><div className="section-text">{children}</div></div>
}
