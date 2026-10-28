import type { CSSProperties, ReactNode } from 'react'

/** 2:3 poster with a subtle inset border; children are drawn over the image, sized to it. */
export function Poster({ url, radius = 20, children, className = '', style }: {
  url: string | null; radius?: number; children?: ReactNode; className?: string; style?: CSSProperties
}) {
  return (
    <div className={`poster ${className}`} style={{ borderRadius: radius, '--r': `${radius}px`, ...style } as CSSProperties}>
      {url ? <img src={url} alt="" draggable={false} /> : <div className="poster-placeholder" />}
      {children}
      <div className="poster-inset" style={{ borderRadius: radius }} />
    </div>
  )
}
