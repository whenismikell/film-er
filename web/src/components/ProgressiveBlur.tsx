import type { CSSProperties } from 'react'

/** Progressive blur after motion-primitives: stacked backdrop-filter layers, each masked to a band so the
 *  blur strengthens toward `edge`. Place inside a positioned container. */
export function ProgressiveBlur({ edge = 'bottom', coverage = 0.75, maxRadius = 22, layers = 5, style }: {
  edge?: 'top' | 'bottom'; coverage?: number; maxRadius?: number; layers?: number; style?: CSSProperties
}) {
  const dir = edge === 'bottom' ? 'to bottom' : 'to top'
  return (
    <div className="pblur" style={{ [edge]: 0, height: `${coverage * 100}%`, ...style }} aria-hidden>
      {Array.from({ length: layers }, (_, i) => {
        const t0 = (i / layers) * 100, t1 = ((i + 1) / layers) * 100
        const mask = `linear-gradient(${dir}, transparent ${Math.max(0, t0 - 8)}%, black ${t1}%)`
        const blur = `blur(${(maxRadius * (i + 1)) / layers}px)`
        return <div key={i} className="pblur-layer" style={{ maskImage: mask, WebkitMaskImage: mask, backdropFilter: blur, WebkitBackdropFilter: blur }} />
      })}
    </div>
  )
}
