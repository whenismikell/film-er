/* The landing page's counting numbers: Motion's (Framer Motion's) animate() driving a number from one value to
   another, written into the page each frame. Bundled on its own for the static site (web/site) by
   `npm run build`, which writes dist/counter.js; landing.js loads it when a section's numbers near the screen.

   Every count starts at 0. A number with a base (data-count-from) first races from 0 to its base at an even
   pace (0.4 s), then runs on from the base to its value as before: an exponential ease-out, fast at first
   and slowing right down as it arrives. The ease-out starts at about the race's own pace, so the handover
   does not show. */
import { animate } from 'motion'

export interface CountOptions { to: number; base?: number; decimals?: number; suffix?: string; duration?: number; race?: number; delay?: number }

export function format(value: number, decimals = 0, suffix = '') {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value) + suffix
}

export function count(el: HTMLElement, { to, base = 0, decimals = 0, suffix = '', duration = 2.4, race = 0.4, delay = 0 }: CountOptions) {
  const write = (v: number) => { el.textContent = format(v, decimals, suffix) }
  const settle = () => animate(base, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: write, onComplete: () => write(to) })
  write(0)
  if (base <= 0) return animate(0, to, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: write, onComplete: () => write(to) })
  return animate(0, base, { duration: race, delay, ease: 'linear', onUpdate: write, onComplete: () => { write(base); settle() } })
}
