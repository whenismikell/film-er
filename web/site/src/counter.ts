/* The landing page's counting numbers: Motion's (Framer Motion's) animate() driving a number from one value to
   another, written into the page each frame. Bundled on its own for the static site (web/site) by
   `npm run build`, which writes dist/counter.js; landing.js loads it when a section's numbers near the screen.

   Every count starts at 0. A number with a base (data-count-from) first races from 0 to its base at an even
   pace (0.4 s), then runs on from the base to its value as before: an exponential ease-out, fast at first
   and slowing right down as it arrives. The ease-out starts at about the race's own pace, so the handover
   does not show.

   Each frame changes the digits inside the number's own text node. Writing textContent replaces that node,
   a change to the page's tree, and the kit's :has() rules then make the browser restyle the whole page
   (about 650 elements) on every frame of a count; changing the node's text restyles nothing. */
import { animate } from 'motion'

export interface CountOptions { to: number; base?: number; decimals?: number; suffix?: string; duration?: number; race?: number; delay?: number }

const formats = new Map<number, Intl.NumberFormat>()

export function format(value: number, decimals = 0, suffix = '') {
  let f = formats.get(decimals)
  if (!f) formats.set(decimals, (f = new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })))
  return f.format(value) + suffix
}

// the element's one text node, made once if it has none
function textOf(el: HTMLElement): Text {
  const t = el.firstChild
  if (t instanceof Text && !t.nextSibling) return t
  const n = document.createTextNode(el.textContent || '')
  el.replaceChildren(n)
  return n
}

export function count(el: HTMLElement, { to, base = 0, decimals = 0, suffix = '', duration = 2.4, race = 0.4, delay = 0 }: CountOptions) {
  const text = textOf(el)
  const write = (v: number) => { const s = format(v, decimals, suffix); if (text.data !== s) text.data = s }
  const settle = () => animate(base, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: write, onComplete: () => write(to) })
  write(0)
  if (base <= 0) return animate(0, to, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: write, onComplete: () => write(to) })
  return animate(0, base, { duration: race, delay, ease: 'linear', onUpdate: write, onComplete: () => { write(base); settle() } })
}
