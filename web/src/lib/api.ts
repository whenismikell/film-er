// Mirrors api/filmer_api/models.py. Field names are the API's snake_case.

export const API_BASE: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? 'http://2.28.114.134:8010'

export interface Provider { id: number; name: string; logo: string | null }
export interface Card {
  tmdb_id: number; title: string; original_title: string | null; original_language: string | null
  year: number | null; runtime: number | null; vote_average: number | null
  poster: string | null; backdrop: string | null; overview: string; tagline: string
  genres: string[]; directors: string[]; cast: string[]; providers: Record<string, Provider[]>
}
export interface SearchHit { tmdb_id: number; title: string; year: number | null; poster: string | null }
export type SessionStatus = 'swiping' | 'showdown' | 'done'
export interface SessionState {
  id: string; seed: Card; target: number; region: string; status: SessionStatus
  shortlist: number[]; shortlist_count: number; reject_streak: number; swipes: number; pick: number | null
}
export interface SessionResponse { session: SessionState; cards: Card[] }
export type Verdict = 'left' | 'right'
export interface Duel { winner: number; loser: number }
export interface Region { region: string; films: number }

export class APIError extends Error { constructor(public status: number, message: string) { super(message) } }

async function send<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } })
  if (!res.ok) {
    let detail = `Server returned ${res.status}`
    try { detail = (await res.json()).detail ?? detail } catch { /* keep default */ }
    throw new APIError(res.status, detail)
  }
  return res.json() as Promise<T>
}
const post = <T,>(path: string, body: unknown) => send<T>(path, { method: 'POST', body: JSON.stringify(body) })

export const api = {
  search: (q: string) => send<SearchHit[]>(`/search?q=${encodeURIComponent(q)}&limit=12`),
  regions: () => send<Region[]>('/regions'),
  createSession: (seed: number, target: number, region: string, installId: string) =>
    post<SessionResponse>('/sessions', { seed_tmdb_id: seed, target, region, install_id: installId }),
  verdict: (session: string, tmdbId: number, verdict: Verdict) =>
    post<SessionResponse>(`/sessions/${session}/verdicts`, { tmdb_id: tmdbId, verdict }),
  finish: (session: string) => post<SessionResponse>(`/sessions/${session}/finish`, {}),
  showdown: (session: string, duels: Duel[], pick: number) => post<SessionResponse>(`/sessions/${session}/showdown`, { duels, pick }),
  feedback: (session: string, stars: number, text: string | null) =>
    post<{ ok: boolean }>(`/sessions/${session}/feedback`, text ? { stars, text } : { stars }),
}

// Helpers shared by the screens (same rules as the iOS Card extensions).
const KIND_ORDER = ['flatrate', 'free', 'ads', 'rent', 'buy']
export function providerSummary(card: Card): { kind: string; providers: Provider[] }[] {
  const seen = new Set<string>()
  const out: { kind: string; providers: Provider[] }[] = []
  for (const kind of KIND_ORDER) {
    const list = card.providers[kind]
    if (!list) continue
    const fresh = list.filter((p) => { if (seen.has(p.name)) return false; seen.add(p.name); return true })
    if (fresh.length) out.push({ kind, providers: fresh })
  }
  return out
}
export function runtimeText(card: Card): string | null {
  if (!card.runtime || card.runtime <= 0) return null
  return `${Math.floor(card.runtime / 60)}h ${card.runtime % 60}m`
}
export function titleLine(c: { title: string; year: number | null }): string {
  return c.year ? `${c.title} (${c.year})` : c.title
}
export function kindLabel(kind: string): string {
  return { flatrate: 'Stream', free: 'Free', ads: 'Free with ads', rent: 'Rent', buy: 'Buy' }[kind] ?? kind
}
