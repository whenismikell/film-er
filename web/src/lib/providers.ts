import type { Card, Provider } from './api'
import { hueOfHex } from './oklch'

const BRANDS: [string, number][] = [
  ['netflix', 0xe50914], ['prime video', 0x00a8e1], ['amazon', 0x00a8e1], ['disney', 0x113ccf], ['hbo', 0x5822b4],
  ['google play', 0x01875f], ['youtube', 0xff0000], ['rakuten', 0xbf0000], ['cinobo', 0xff6b00], ['plex', 0xe5a00d],
  ['paramount', 0x0064ff], ['hulu', 0x1ce783], ['mubi', 0x0a7aff], ['sky', 0x0072c9], ['now', 0x0072c9],
  ['microsoft', 0x0078d4], ['crunchyroll', 0xf47521], ['curiosity', 0xffc000], ['vudu', 0x3399ff], ['fandango', 0x3399ff],
  ['apple tv', 0xa2aaad], ['peacock', 0xa2aaad],
]
const NEUTRAL = new Set(['apple tv', 'peacock'])
const ACCENT_HUE = hueOfHex(0xfa5c4d)

/** CSS colour for a provider: oklch(0.69 0.24 H), or neutral for black-brand services. */
export function providerColor(name: string, alpha = 1): string {
  const n = name.toLowerCase()
  for (const [key, hex] of BRANDS) if (n.includes(key)) {
    const c = NEUTRAL.has(key) ? 0 : 0.24
    return `oklch(0.69 ${c} ${hueOfHex(hex).toFixed(1)} / ${alpha})`
  }
  return `oklch(0.69 0.24 ${ACCENT_HUE.toFixed(1)} / ${alpha})`
}

export function providerIcon(name: string, kind: string): 'appletv' | 'play' | 'ticket' | 'cart' {
  const n = name.toLowerCase()
  if (n.includes('apple tv')) return 'appletv'
  if (kind === 'rent') return 'ticket'
  if (kind === 'buy') return 'cart'
  return 'play'
}

/** TMDB has no per-shop deep links, so each pill opens the shop's own search for the film. */
export function providerURL(p: Provider, card: Card, region: string): string {
  const q = encodeURIComponent(card.title + (card.year ? ` ${card.year}` : ''))
  const t = encodeURIComponent(card.title)
  const cc = region.toLowerCase()
  const n = p.name.toLowerCase()
  if (n.includes('apple tv')) return `https://tv.apple.com/${cc}/search?term=${t}`
  if (n.includes('netflix')) return `https://www.netflix.com/search?q=${t}`
  if (n.includes('google play')) return `https://play.google.com/store/search?q=${q}&c=movies`
  if (n.includes('amazon') || n.includes('prime video')) return `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${t}`
  if (n.includes('disney')) return `https://www.disneyplus.com/search?q=${t}`
  if (n.includes('youtube')) return `https://www.youtube.com/results?search_query=${q}+movie`
  if (n.includes('rakuten')) return `https://www.rakuten.tv/${cc}/search?q=${t}`
  return `https://www.justwatch.com/${cc}/search?q=${t}`
}
