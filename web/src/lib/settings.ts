import { api } from './api'
import { createStore } from './store'

export const TARGETS = [15, 30, 50, 100]
const QUICK_REGIONS = ['CY', 'GR', 'US', 'GB', 'DE', 'FR']

interface SettingsState {
  target: number; region: string; showHelpers: boolean; installId: string
  availableRegions: string[]; completedSessions: number
}

function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v === null ? fallback : (JSON.parse(v) as T) } catch { return fallback }
}
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode */ } }

function deviceRegion(): string {
  try { const r = new Intl.Locale(navigator.language).maximize().region; if (r) return r } catch { /* fall through */ }
  return 'US'
}

export const settings = createStore<SettingsState>({
  target: TARGETS.includes(read('target', 30)) ? read('target', 30) : 30,
  region: read('region', deviceRegion()),
  showHelpers: read('showHelpers', true),
  installId: read('installId', crypto.randomUUID()),
  availableRegions: read('availableRegions', QUICK_REGIONS),
  completedSessions: read('completedSessions', 0),
})
write('installId', settings.get().installId)

export function setSetting<K extends keyof SettingsState>(key: K, value: SettingsState[K]) {
  settings.set({ [key]: value } as Partial<SettingsState>)
  write(key, value)
}

export async function refreshRegions() {
  try {
    const list = (await api.regions()).map((r) => r.region)
    if (list.length) setSetting('availableRegions', list)
  } catch { /* keep cached */ }
}

const regionNames = new Intl.DisplayNames(undefined, { type: 'region' })
export function regionName(code: string): string { try { return regionNames.of(code) ?? code } catch { return code } }

/** ADR-0010: ask for feedback on every third completed session. */
export function recordCompletedSession(): boolean {
  const n = settings.get().completedSessions + 1
  setSetting('completedSessions', n)
  return n % 3 === 0
}
