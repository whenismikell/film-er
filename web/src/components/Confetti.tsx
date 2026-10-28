import { useEffect, useRef } from 'react'

/** Confetti dropping from the top of its container; random every mount, canvas-simulated (port of the iOS one). */
interface Piece { spawn: number; x: number; vx: number; vy: number; sway: number; swayFreq: number; spin: number; phase: number; w: number; h: number; color: string; round: boolean; life: number }
const PALETTE = ['#fa5c4d', '#ffcc33', '#66ccf2', '#fa8cbf', '#8ce699', '#ffffff']
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export function Confetti({ duration = 2, count = 110, className = '' }: { duration?: number; count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const pieces: Piece[] = Array.from({ length: count }, () => ({
      spawn: rnd(0, duration), x: rnd(-0.02, 1.02), vx: rnd(-30, 30), vy: rnd(60, 160), sway: rnd(8, 30), swayFreq: rnd(1.5, 3.5),
      spin: rnd(-6, 6), phase: rnd(0, Math.PI * 2), w: Math.random() < 0.5 ? 10 : 7, h: Math.random() < 0.5 ? 6 : 7,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)], round: Math.random() < 1 / 3, life: rnd(4.5, 7),
    }))
    const start = performance.now()
    let raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => { canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr }
    resize()
    const frame = (now: number) => {
      const t = (now - start) / 1000
      const W = canvas.width / dpr, H = canvas.height / dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      let alive = false
      for (const p of pieces) {
        const age = t - p.spawn
        if (age < 0 || age >= p.life) { if (age < 0) alive = true; continue }
        const y = -14 + p.vy * age + 0.5 * 420 * age * age * 0.35
        if (y > H + 20) continue
        alive = true
        const x = p.x * W + p.vx * age + Math.sin(age * p.swayFreq + p.phase) * p.sway
        ctx.globalAlpha = age > p.life - 1 ? Math.max(0, p.life - age) : 1
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.phase + p.spin * age)
        const w = p.w * Math.max(0.15, Math.abs(Math.cos(age * p.spin * 0.7 + p.phase)))
        ctx.fillStyle = p.color
        if (p.round) { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, p.h / 2, 0, 0, Math.PI * 2); ctx.fill() }
        else ctx.fillRect(-w / 2, -p.h / 2, w, p.h)
        ctx.restore()
      }
      if (alive) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [duration, count])
  return <canvas ref={ref} className={`confetti ${className}`} aria-hidden />
}

/** A few white shards flung from the centre on impact; they fall off-screen without fading. */
export function ShardBurst({ delay = 0.16, count = 8 }: { delay?: number; count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr
    const shards = Array.from({ length: count }, () => {
      const a = rnd(0, Math.PI * 2), v = rnd(140, 400)
      return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: rnd(3, 9), h: rnd(2, 5), spin: rnd(-10, 10), rot: rnd(0, 6) }
    })
    let raf = 0
    const start = performance.now() + delay * 1000
    const frame = (now: number) => {
      const t = (now - start) / 1000
      const W = canvas.width / dpr, H = canvas.height / dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H)
      let alive = false
      if (t >= 0) for (const s of shards) {
        const x = W / 2 + s.vx * t, y = H / 2 + s.vy * t + 0.5 * 420 * t * t
        if (y > H + 20) continue
        alive = true
        ctx.save(); ctx.translate(x, y); ctx.rotate(s.rot + s.spin * t); ctx.fillStyle = '#fff'; ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h); ctx.restore()
      } else alive = true
      if (alive) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [delay, count])
  return <canvas ref={ref} className="shards" aria-hidden />
}
