// Inline SVG icons (SF Symbols are not available on the web). 24×24 viewBox, stroke-based, currentColor.
import type { SVGProps } from 'react'

const base = (p: SVGProps<SVGSVGElement>) => ({
  width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, ...p,
})
export const Magnifier = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
export const Gear = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="12" cy="12" r="3.2" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
export const XMark = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>
export const Heart = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)} fill="currentColor" stroke="none"><path d="M12 21s-7.5-4.6-9.5-9.3C1.2 8.5 3.4 5 7 5c2 0 3.4 1 5 3 1.6-2 3-3 5-3 3.6 0 5.8 3.5 4.5 6.7C19.5 16.4 12 21 12 21z" /></svg>
export const Flag = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)} fill="currentColor" stroke="none"><path d="M5 2.5a1 1 0 0 1 1 1V4h12.2a.8.8 0 0 1 .7 1.2l-2.2 4.3 2.2 4.3a.8.8 0 0 1-.7 1.2H6v6a1 1 0 1 1-2 0v-17a1 1 0 0 1 1-1zM6 6v2h3V6H6zm3 2v2h3V8H9zm3-2v2h3V6h-3zm3 2v2h2.6l-1-2H15zm-3 2v2h3v-2h-3zm-3 2v2h3v-2H9zm-3-2v2h3v-2H6zm0 2v1h3v-1H6zm6 0v1h3v-1h-3zm3 0v1h2.6l-.5-1H15z" /></svg>
export const ArrowRight = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
export const ArrowUpRight = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M7 17 17 7M9 7h8v8" /></svg>
export const Play = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l6-3.5z" /></svg>
export const Ticket = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 9V6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4z" /><path d="M13 5v14" strokeDasharray="2 2" /></svg>
export const Cart = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 4h2.5l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.4-1l1.8-6.2H7" /><circle cx="10" cy="20" r="1.3" /><circle cx="17.5" cy="20" r="1.3" /></svg>
export const AppleTV = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="3" y="5" width="18" height="12" rx="2.5" /><path d="M8 21h8" /></svg>
export const Star = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)} fill="currentColor" stroke="none"><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>
export const Film = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></svg>
export const Spinner = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)} className={`spinner ${p.className ?? ''}`}><path d="M12 3a9 9 0 1 0 9 9" /></svg>
