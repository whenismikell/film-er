import { motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, type ReactNode } from 'react'

/** Two-faced card with a real 3D flip. Face visibility is driven by the rotation angle rather than
 *  backface-visibility alone: Safari drops that hint for faces that contain composited layers
 *  (backdrop-filter, transformed images), which showed the back face mirrored for a frame. */
export function FlipCard({ flipped, front, back, className = '' }: { flipped: boolean; front: ReactNode; back: ReactNode; className?: string }) {
  const angle = useMotionValue(flipped ? 180 : 0)
  const frontVis = useTransform(angle, (a) => (a < 90 ? 'visible' : 'hidden'))
  const backVis = useTransform(angle, (a) => (a < 90 ? 'hidden' : 'visible'))
  useEffect(() => {
    const controls = animateAngle(angle, flipped ? 180 : 0)
    return () => controls.stop()
  }, [flipped, angle])
  return (
    <div className={`flip ${className}`}>
      <motion.div className="flip-inner" style={{ rotateY: angle }}>
        <motion.div className="flip-face" style={{ visibility: frontVis }}>{front}</motion.div>
        <motion.div className="flip-face flip-back" style={{ visibility: backVis }}>{back}</motion.div>
      </motion.div>
    </div>
  )
}
import { animate, type MotionValue } from 'motion/react'
function animateAngle(v: MotionValue<number>, to: number) {
  return animate(v, to, { type: 'spring', duration: 0.5, bounce: 0.12 })
}
