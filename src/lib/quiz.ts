import { inPart } from './data'
import { isSupported, optionCount } from './grading'
import type { AppState, Question, QuizItem } from './types'

export type Rng = () => number
export type Pool = 'all' | 'redo' | 'wrong' | 'saved'

export interface Filter {
  topic: number | null
  part: number | null
  pool: Pool
}

export const ALL: Filter = { topic: null, part: null, pool: 'all' }

/** Fisher–Yates, trả về mảng mới. */
export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

export function selectQuestions(list: Question[], filter: Filter, state: Pick<AppState, 'stats' | 'saved'>): Question[] {
  return list.filter((q) => {
    if (!isSupported(q)) return false
    if (filter.topic !== null && q.topic !== filter.topic) return false
    if (filter.part !== null && !inPart(q.id, filter.part)) return false
    const stat = state.stats[q.id]
    if (filter.pool === 'redo') return stat?.last === 'wrong'
    if (filter.pool === 'wrong') return (stat?.wrong ?? 0) > 0
    if (filter.pool === 'saved') return state.saved.includes(q.id)
    return true
  })
}

/** Giới hạn số câu trong khoảng 1..available (0 nếu không có câu nào). */
export const clampCount = (n: number, available: number) => Math.min(available, Math.max(1, Math.floor(Number.isFinite(n) ? n : 1)))

/** Lấy mẫu không lặp và cố định thứ tự phương án của từng câu. */
export function buildItems(pool: Question[], count: number, shuffleOptions: boolean, rng: Rng = Math.random): QuizItem[] {
  return shuffle(pool, rng)
    .slice(0, clampCount(count, pool.length))
    .map((q) => {
      const order = Array.from({ length: optionCount(q) }, (_, i) => i)
      return { qid: q.id, order: shuffleOptions ? shuffle(order, rng) : order }
    })
}
