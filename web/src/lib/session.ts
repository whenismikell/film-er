// Mirrors ios/Filmer/State/SessionModel.swift: seed → swiping → showdown → pick.
import { api, type Card, type Duel, type SearchHit, type SessionResponse, type SessionState, type Verdict } from './api'
import { settings } from './settings'
import { createStore } from './store'

export type Phase =
  | { kind: 'seed' }
  | { kind: 'starting'; seed: SearchHit }
  | { kind: 'swiping' }
  | { kind: 'showdown' }
  | { kind: 'pick'; card: Card }

interface SessionData {
  phase: Phase
  session: SessionState | null
  queue: Card[]
  seen: Record<number, Card>
  shortlistCount: number
  rejectStreak: number
  error: string | null
  champion: Card | null
  challengers: Card[]
  duels: Duel[]
}

export const STREAK_NUDGE = 20   // ADR-0011

const initial: SessionData = {
  phase: { kind: 'seed' }, session: null, queue: [], seen: {}, shortlistCount: 0, rejectStreak: 0,
  error: null, champion: null, challengers: [], duels: [],
}
export const session = createStore<SessionData>(initial)

let judged = new Set<number>()
let chain: Promise<void> = Promise.resolve()
let generation = 0

export function target() { return session.get().session?.target ?? settings.get().target }
export function canFinishEarly() { const s = session.get(); return s.phase.kind === 'swiping' && s.shortlistCount >= 1 }
export function showStreakNudge() { const s = session.get(); return s.phase.kind === 'swiping' && s.rejectStreak >= STREAK_NUDGE && s.shortlistCount >= 1 }
export function totalDuels() { return Math.max(0, (session.get().session?.shortlist.length ?? 0) - 1) }

export async function start(seed: SearchHit) {
  const gen = ++generation
  session.set({ phase: { kind: 'starting', seed }, error: null })
  try {
    const st = settings.get()
    const resp = await api.createSession(seed.tmdb_id, st.target, st.region, st.installId)
    if (gen !== generation) return
    apply(resp)
    session.set({ phase: { kind: 'swiping' } })
    for (const c of resp.cards.slice(1, 4)) if (c.poster) { const img = new Image(); img.src = c.poster }
  } catch (e) {
    session.set({ error: (e as Error).message, phase: { kind: 'seed' } })
  }
}

export function reset() {
  generation++
  judged = new Set()
  chain = Promise.resolve()
  session.set({ ...initial, seen: {} })
}

export function swipe(card: Card, verdict: Verdict) {
  const s = session.get()
  if (s.phase.kind !== 'swiping' || !s.session || judged.has(card.tmdb_id)) return
  judged.add(card.tmdb_id)
  session.set({
    queue: s.queue.filter((c) => c.tmdb_id !== card.tmdb_id),
    shortlistCount: verdict === 'right' ? s.shortlistCount + 1 : s.shortlistCount,
    rejectStreak: verdict === 'right' ? 0 : s.rejectStreak + 1,
  })
  const sid = s.session.id
  const gen = generation
  // Verdicts go out strictly in order so the server's trace matches the user's (ADR-0025).
  chain = chain.then(async () => {
    try { const resp = await api.verdict(sid, card.tmdb_id, verdict); if (gen === generation) apply(resp) }
    catch (e) { session.set({ error: (e as Error).message }) }
  })
}

export function finishEarly() {
  const s = session.get()
  if (!s.session || !canFinishEarly()) return
  const sid = s.session.id
  const gen = generation
  chain = chain.then(async () => {
    try { const resp = await api.finish(sid); if (gen === generation) apply(resp) }
    catch (e) { session.set({ error: (e as Error).message }) }
  })
}

function apply(resp: SessionResponse) {
  const s = session.get()
  const seen = { ...s.seen }
  for (const c of resp.cards) seen[c.tmdb_id] = c
  seen[resp.session.seed.tmdb_id] = resp.session.seed
  const existing = new Set(s.queue.map((c) => c.tmdb_id))
  const incoming = resp.cards.filter((c) => !judged.has(c.tmdb_id) && !existing.has(c.tmdb_id))
  session.set({
    session: resp.session, seen,
    queue: [...s.queue, ...incoming],
    shortlistCount: Math.max(s.shortlistCount, resp.session.shortlist_count),
  })
  const phase = session.get().phase
  if (resp.session.status === 'showdown' && phase.kind === 'swiping') beginShowdown(resp.session.shortlist)
  else if (resp.session.status === 'done' && resp.session.pick !== null) {
    const card = seen[resp.session.pick]
    if (card) finish(card)
  }
}

function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

function beginShowdown(ids: number[]) {
  const seen = session.get().seen
  const films = shuffle(ids.map((id) => seen[id]).filter(Boolean))   // ADR-0006: not swipe order
  if (films.length < 2) { if (films[0]) finish(films[0]); return }
  session.set({ champion: films[0], challengers: films.slice(1), duels: [], queue: [], phase: { kind: 'showdown' } })
}

export function choose(winner: Card) {
  const s = session.get()
  if (s.phase.kind !== 'showdown' || !s.champion || !s.challengers.length) return
  const challenger = s.challengers[0]
  const loser = winner.tmdb_id === s.champion.tmdb_id ? challenger : s.champion
  const duels = [...s.duels, { winner: winner.tmdb_id, loser: loser.tmdb_id }]
  const challengers = s.challengers.slice(1)
  session.set({ duels, champion: winner, challengers })
  if (!challengers.length && s.session) {
    const sid = s.session.id
    api.showdown(sid, duels, winner.tmdb_id).then(apply).catch((e: Error) => { session.set({ error: e.message }); finish(winner) })
  }
}

function finish(card: Card) {
  if (session.get().phase.kind === 'pick') return
  session.set({ phase: { kind: 'pick', card } })
}

export async function sendFeedback(stars: number, text: string) {
  const s = session.get().session
  if (!s) return
  try { await api.feedback(s.id, stars, text.trim() || null) } catch { /* best effort */ }
}
