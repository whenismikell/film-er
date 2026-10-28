import { useSyncExternalStore } from 'react'

/** Minimal external store: one state object, replaced on every set. */
export function createStore<T extends object>(initial: T) {
  let state = initial
  const subs = new Set<() => void>()
  return {
    get: () => state,
    set: (patch: Partial<T> | ((s: T) => Partial<T>)) => {
      state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
      subs.forEach((f) => f())
    },
    subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } },
  }
}
export type Store<T extends object> = ReturnType<typeof createStore<T>>
export function useStore<T extends object>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}
