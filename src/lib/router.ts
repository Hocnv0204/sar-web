import { useSyncExternalStore } from 'react'

export interface Route {
  path: string[]
  query: URLSearchParams
}

/** Định tuyến bằng hash nên chạy được trên mọi máy chủ tệp tĩnh. */
export function parseHash(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?')
  return { path: path.split('/').filter(Boolean).map(safeDecode), query: new URLSearchParams(query) }
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

export const navigate = (to: string) => {
  window.location.hash = to
}

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash)
