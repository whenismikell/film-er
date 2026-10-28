import { motion } from 'motion/react'
import type { ReactNode } from 'react'

/** Two-faced card with a real 3D flip; faces hide their backs, so nothing behind shows through. */
export function FlipCard({ flipped, front, back, className = '' }: { flipped: boolean; front: ReactNode; back: ReactNode; className?: string }) {
  return (
    <div className={`flip ${className}`}>
      <motion.div className="flip-inner" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: 'spring', duration: 0.5, bounce: 0.12 }}>
        <div className="flip-face">{front}</div>
        <div className="flip-face flip-back">{back}</div>
      </motion.div>
    </div>
  )
}
