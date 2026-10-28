import { motion, useReducedMotion } from 'motion/react'

/** Round-start helper: darkens the card, a pointing hand taps a ring sitting exactly on its fingertip. */
export function TapHint({ onDismiss }: { onDismiss: () => void }) {
  const reduce = useReducedMotion()
  return (
    <div className="taphint" onClick={onDismiss} role="button" aria-label="Tap to see more details. Tap to start.">
      <TappingHand animated={!reduce} />
      <div className="taphint-text">Tap to see more details</div>
    </div>
  )
}

// Material "touch_app" hand (Apache 2.0) scaled into a 100×100 box: finger pointing straight up,
// fingertip at (48, 27).
const TIP = { x: 48, y: 27 }
const HAND = 'M18.84 15.87l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z'

export function TappingHand({ animated }: { animated: boolean }) {
  const press = { duration: 1.2, repeat: Infinity, times: [0, 0.25, 0.45, 1], ease: 'easeInOut' as const }
  return (
    <div className="hand-wrap">
      <motion.svg width="100" height="100" viewBox="0 0 24 24" className="hand"
        animate={animated ? { y: [0, 7, 0, 0], scale: [1, 0.94, 1, 1] } : undefined} transition={press} style={{ transformOrigin: '50% 100%' }}>
        <path d={HAND} fill="#fff" />
      </motion.svg>
      <motion.div className="hand-ring" style={{ left: TIP.x, top: TIP.y }}
        animate={animated ? { scale: [2.3, 0.5, 2.3, 2.3], opacity: [0, 0.9, 0, 0] } : { opacity: 0.9, scale: 1 }} transition={press} />
    </div>
  )
}
