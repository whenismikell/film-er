import { AnimatePresence, motion } from 'motion/react'
import { PhoneFrame } from './components/PhoneFrame'
import { session } from './lib/session'
import { useStore } from './lib/store'
import { Pick } from './screens/Pick'
import { Seed } from './screens/Seed'
import { Showdown } from './screens/Showdown'
import { Swipe } from './screens/Swipe'

export default function App() {
  const s = useStore(session)
  const key = s.phase.kind === 'starting' ? 'seed' : s.phase.kind
  return (
    <PhoneFrame>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={key} className="page" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          {key === 'seed' && <Seed />}
          {key === 'swiping' && <Swipe />}
          {key === 'showdown' && <Showdown />}
          {s.phase.kind === 'pick' && <Pick card={s.phase.card} />}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>
        {s.error && (
          <motion.div className="alert-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="alert" initial={{ scale: 1.1 }} animate={{ scale: 1 }} exit={{ scale: 1.1 }} role="alertdialog">
              <h3>Something went wrong</h3>
              <p>{s.error}</p>
              <button className="alert-btn" onClick={() => session.set({ error: null })}>OK</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PhoneFrame>
  )
}
