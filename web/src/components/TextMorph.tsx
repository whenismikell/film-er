import { useEffect, useRef, useState } from 'react'

/** Character-level text morph after torph: shared characters keep identity, new ones grow from zero width
 *  while un-blurring, one after another; removed ones shrink away. Same algorithm as the iOS TextMorph. */
interface Glyph { id: number; ch: string; visible: boolean }

export function TextMorph({ text, className = '', stagger = 90 }: { text: string; className?: string; stagger?: number }) {
  const [glyphs, setGlyphs] = useState<Glyph[]>(() => [...text].map((ch, i) => ({ id: i, ch, visible: true })))
  const nextId = useRef(text.length)
  const widths = useRef<Map<string, number>>(new Map())
  const host = useRef<HTMLSpanElement>(null)
  const run = useRef(0)

  const width = (ch: string) => {
    const cached = widths.current.get(ch)
    if (cached !== undefined) return cached
    const el = host.current
    if (!el) return 0
    const c = document.createElement('canvas').getContext('2d')!
    c.font = getComputedStyle(el).font
    const w = Math.ceil(c.measureText(ch).width)
    widths.current.set(ch, w)
    return w
  }

  useEffect(() => {
    const id = ++run.current
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
    ;(async () => {
      const old = glyphs
      const target = [...text]
      if (old.map((g) => g.ch).join('') === text) return
      const keep = lcs(old.map((g) => g.ch), target)
      const keptOld = new Set(keep.map(([i]) => i))
      if (keptOld.size < old.length) {
        setGlyphs(old.map((g, i) => (keptOld.has(i) ? g : { ...g, visible: false })))
        await sleep(380)
        if (id !== run.current) return
      }
      const result: Glyph[] = []
      const newIds: number[] = []
      let k = 0
      target.forEach((ch, j) => {
        if (k < keep.length && keep[k][1] === j) { result.push(old[keep[k][0]]); k++ }
        else { const g = { id: nextId.current++, ch, visible: false }; newIds.push(g.id); result.push(g) }
      })
      setGlyphs(result)
      for (const gid of newIds) {
        await sleep(stagger)
        if (id !== run.current) return
        setGlyphs((gs) => gs.map((g) => (g.id === gid ? { ...g, visible: true } : g)))
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  return (
    <span ref={host} className={`morph ${className}`} aria-label={text} role="text">
      {glyphs.map((g) => (
        <span key={g.id} className={`morph-glyph ${g.visible ? 'in' : ''}`} style={{ width: g.visible ? width(g.ch) : 0 }} aria-hidden>
          {g.ch === ' ' ? ' ' : g.ch}
        </span>
      ))}
    </span>
  )
}

function lcs(a: string[], b: string[]): [number, number][] {
  const n = a.length, m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: [number, number][] = []
  let i = 0, j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push([i, j]); i++; j++ }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++
    else j++
  }
  return out
}
