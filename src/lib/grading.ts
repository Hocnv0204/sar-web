import type { AnswerValue, Question, Status } from './types'

interface Grader<Q extends Question> {
  /** Số phương án có thể đảo; 0 nếu loại câu không có phương án. */
  optionCount(q: Q): number
  isCorrect(q: Q, answer: AnswerValue): boolean
}

const graders: { [T in Question['type']]: Grader<Extract<Question, { type: T }>> } = {
  single: {
    optionCount: (q) => q.options.length,
    isCorrect: (q, answer) => answer === q.correctIndex,
  },
}

/** Loại câu chưa hỗ trợ vẫn tra cứu được nhưng không đưa vào luyện tập và thi thử. */
export const isSupported = (q: Question) => Object.hasOwn(graders, q.type)
export const optionCount = (q: Question) => graders[q.type].optionCount(q)

export function grade(q: Question, answer: AnswerValue | null | undefined): Status {
  if (answer === null || answer === undefined) return 'blank'
  return graders[q.type].isCorrect(q, answer) ? 'correct' : 'wrong'
}

export interface Tally {
  correct: number
  wrong: number
  blank: number
  total: number
}

export function tally(items: { status: Status }[]): Tally {
  const t: Tally = { correct: 0, wrong: 0, blank: 0, total: items.length }
  for (const i of items) t[i.status]++
  return t
}

/** Thang 10; câu bỏ trống vẫn nằm trong mẫu số. */
export const score = (t: Tally) => (t.total ? (10 * t.correct) / t.total : 0)
