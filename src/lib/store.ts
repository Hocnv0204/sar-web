import { useSyncExternalStore } from 'react'
import { emptyState, parseState } from './state'
import type { AppState } from './types'

export const STORAGE_KEY = 'sar-web:v1'

let state: AppState | null = null
let saveFailed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function read(): AppState {
  try {
    return parseState(localStorage.getItem(STORAGE_KEY))
  } catch {
    return state ?? emptyState()
  }
}

export const getState = (): AppState => (state ??= read())

/** Luôn đọc bản mới nhất trước khi sửa, để hai tab không ghi đè lên nhau. */
export function update(fn: (s: AppState) => AppState): AppState {
  const before = saveFailed ? getState() : read()
  const next = fn(before)
  state = next
  if (next !== before) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      saveFailed = false
    } catch {
      saveFailed = true
    }
  }
  emit()
  return next
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      state = read()
      emit()
    }
  })
}

export const useAppState = () => useSyncExternalStore(subscribe, getState)
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed)
